/// <reference path="../pb_data/types.d.ts" />
onBootstrap((e) => {
  e.next();

  console.log("App initialized!");
});

routerAdd(
  "POST",
  "/api/myapp/settings",
  (e) => {
    // do something ...
    return e.json(200, { success: true });
  },
  $apis.requireAuth(),
);

routerAdd("GET", "/api/hello/{name}", (e) => {
  if (!e.request) return e.json(400, { message: "Invalid request" });
  let name = e.request.pathValue("name");

  return e.json(200, { message: "Hello " + name });
});
routerAdd("GET", "/api/cart/{name}", (e) => {
  if (!e.request) return e.json(400, { message: "Invalid request" });
  let name = e.request.pathValue("name");

  return e.json(200, { message: "Hello " + name });
});

routerAdd(
  "POST",
  "/api/cart",
  (e) => {
    // Step 1: Initialize fees object to store delivery and total fees
    const fees = {
      deliveryFee: 0,
      totalFees: 0,
    };

    // Step 2: Get the authenticated user's ID
    const user_id = e.requestInfo().auth?.id;

    // Step 3: Define a helper function to calculate distance between two coordinates in kilometers
    //@ts-ignore
    function getDistanceKm(lat1, lon1, lat2, lon2) {
      const R = 6371; // Earth radius in km
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLon = ((lon2 - lon1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c; // Distance in km
    }

    // Step 4: Guard - Ensure the request object exists
    if (!e.request)
      return e.json(400, {
        error: "Invalid request",
        message: "Request object is missing",
      });

    // Step 5: Extract the request body and cart data
    const data = e.requestInfo().body;
    const cart = data["cart"];

    // Step 6: Guard - Ensure cart exists in the request
    if (!cart)
      return e.json(400, {
        error: "Invalid request",
        message: "Cart data is missing",
      });

    // Step 7: Get all keys (items) in the cart
    const keys = Object.keys(cart);

    // Step 8: Guard - If cart is empty, return early
    if (keys.length === 0)
      return e.json(200, {
        cart: "cart is empty",
        fees,
        message: "Cart is empty",
      });

    // Step 9: Initialize total fees and options array
    let total_fees = 0;
    let opt = [];

    // Step 10: Retrieve user's delivery location from the database
    const location = $app.findRecordById("deliverySettings", user_id ?? "");

    // Step 11: Guard - Ensure location exists
    if (!location) return e.json(400, { error: "Invalid location" });

    // Step 12: Extract latitude and longitude from location
    const latitude = location.getInt("lat");
    const longitude = location.getInt("lng");

    // Step 13: Guard - Ensure latitude and longitude are valid (not zero)
    if (latitude === 0 || longitude === 0)
      return e.json(400, {
        error: "Invalid location, update location",
        message: "Update Location,Latitude and longitude cannot be zero",
      });

    // Step 14: Set delivery fee calculation parameters
    const price_per_km = 20;
    const base_lat = 6.5352178;
    const base_lng = 3.3794223;

    // Step 15: Calculate distance from base location to user's location
    const distance = getDistanceKm(base_lat, base_lng, latitude, longitude);

    // Step 16: Calculate delivery fee based on distance
    const delivery_fee = distance * price_per_km + 100;
    let out_of_stock = {};
    // Step 17: Loop through each item in the cart to calculate total fees
    // for (let i in keys) {
    //   // Step 17.1: Get the current cart item and its options
    //   const initial_item = cart[i];
    //   const initial_option = cart[i]["options"];

    //   // Step 17.2: Get the product ID and fetch the product record
    //   const item_id = initial_item.productId;
    //   const product = $app.findRecordById("products", item_id);
    //   const product_quantity = product.getInt("quantity");
    //   if (product_quantity == 0) {
    //     //@ts-ignore
    //     out_of_stock[item_id] = true;
    //     total_fees += 0;
    //     continue;
    //   }
    //   // Step 17.3: Get the base price of the product
    //   const basePrice = product.getInt("discountPrice");

    //   //@ts-ignore
    //   let final_price = basePrice * initial_item["quantity"] ?? 1;

    //   const product_options = product.get("options");
    //   const parsed_options = JSON.parse(product_options);
    //   console.info(JSON.stringify(parsed_options));

    //   if (parsed_options) {
    //     const option_keys = Object.keys(parsed_options);
    //     // const option_values = Object.values(parsed_options); // Not used

    //     for (let j of option_keys) {
    //       const selected_value = Object.keys(initial_option[j]["values"])[0];

    //       const product_price =
    //         parsed_options[j]["values"][selected_value]["price"];

    //       opt.push(selected_value, product_price);

    //       final_price += product_price;
    //     }
    //   }
    //   // Step 17.7: Add the final price for this item to the total fees
    //   total_fees += final_price;
    // }
    for (const item of cart) {
      const initial_option = item.options;

      const item_id = item.productId;
      const product = $app.findRecordById("products", item_id);

      if (!product) continue;

      const product_quantity = product.getInt("quantity");

      if (product_quantity === 0) {
        //@ts-ignore
        out_of_stock[item_id] = true;
        continue;
      }

      const basePrice = product.getInt("discountPrice");
      let final_price = basePrice * (item.quantity ?? 1);

      const parsed_options = JSON.parse(product.get("options") || "{}");

      for (const j in parsed_options) {
        const selected_value = Object.keys(
          initial_option?.[j]?.values || {},
        )[0];

        if (!selected_value) continue;

        const optionValue = parsed_options[j]?.values?.[selected_value];

        if (!optionValue) continue;

        final_price += optionValue.price ?? 0;
      }

      total_fees += final_price;
    }

    // Step 18: Round the delivery fee to two decimal places
    const final_delivery_fee = parseFloat(delivery_fee.toFixed(2));

    // Step 19: Return the checkout response with all calculated values
    return e.json(200, {
      message: "checkout",
      fees,
      sub_total_fees: total_fees,
      total_fees: total_fees + final_delivery_fee,
      delivery_fee: final_delivery_fee,
      // opt,
      out_of_stock,
      location,
    });
  },
  $apis.requireAuth(),
);
