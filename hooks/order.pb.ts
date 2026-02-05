/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  // e.app
  // e.record

  e.next();
  const id = e.record?.get("productId");
  const paid_quantity = e.record?.getInt("quantity");
  if (id) {
    const product = $app.findRecordById("products", id);
    const quantity = product.getInt("quantity");
    if (quantity != 0 && quantity && paid_quantity) {
      const new_quantity = quantity - paid_quantity;
      product.set("quantity", new_quantity);
      $app.save(product);
    }
  }
}, "orders");
