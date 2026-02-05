// /// <reference path="../pb_data/types.d.ts" />
// //@ts-ignore

// // Hook
// // onRecordCreate((e) => {
// //   const New_Ajv = require("ajv");

// //   const ajv = new New_Ajv({
// //     allErrors: true,
// //     strict: false,
// //   });

// //   const schema = {
// //     type: ["object", "null"], // allow null
// //     additionalProperties: {
// //       type: "object",
// //       properties: {
// //         type: { enum: ["select"] }, // only "select"
// //         label: { type: "string" },
// //         values: {
// //           type: "object",
// //           minProperties: 1,
// //           additionalProperties: {
// //             type: "object",
// //             properties: {
// //               label: { type: "string" },
// //               price: { type: "number" },
// //             },
// //             required: ["label", "price"],
// //             additionalProperties: false,
// //           },
// //         },
// //       },
// //       required: ["type", "label", "values"],
// //       additionalProperties: false,
// //     },
// //   };

// //   const validate = ajv.compile(schema);
// //   const options = e.record?.get("options") ?? null;
// //   const options_obj = JSON.parse(options);
// //   // Allow null / undefined
// //   if (options == null) {
// //     e.next();
// //     return;
// //   }

// //   const valid = validate(options_obj);

// //   if (!valid) {
// //     console.error(
// //       "Options validation failed:",
// //       JSON.stringify(validate.errors),
// //     );
// //     throw new Error(
// //       "Invalid options: " +
// //         validate.errors.map((err) => err.message).join(", "),
// //     );
// //   }

// //   e.next();
// // }, "products");

// onRecordCreate((e) => {
//   const Ajv = require("ajv");
//   const { ClientResponseError } = require("pocketbase");

//   const ajv = new Ajv({ allErrors: true, strict: false });

//   const schema = {
//     type: ["object", "null"],
//     additionalProperties: {
//       type: "object",
//       properties: {
//         type: { enum: ["select"] },
//         label: { type: "string" },
//         values: {
//           type: "object",
//           minProperties: 1,
//           additionalProperties: {
//             type: "object",
//             properties: {
//               label: { type: "string" },
//               price: { type: "number" },
//             },
//             required: ["label", "price"],
//             additionalProperties: false,
//           },
//         },
//       },
//       required: ["type", "label", "values"],
//       additionalProperties: false,
//     },
//   };

//   const validate = ajv.compile(schema);
//   const options = e.record?.get("options") ?? null;

//   if (!options) {
//     e.next();
//     return;
//   }

//   let options_obj;
//   try {
//     options_obj = JSON.parse(options);
//   } catch {
//     throw new ClientResponseError(400, "Options field contains invalid JSON");
//   }

//   const valid = validate(options_obj);

//   if (!valid) {
//     const messages = validate.errors!.map(
//       (err) => `${err.instancePath || "root"}: ${err.message}`,
//     );
//     throw new ClientResponseError(
//       400,
//       "Invalid options: " + messages.join("; "),
//     );
//   }

//   e.next();
// }, "products");

/// <reference path="../pb_data/types.d.ts" />
// @ts-ignore

onRecordValidate((e) => {
  //@ts-ignore
  const Ajv = require("ajv");

  const ajv = new Ajv({
    allErrors: true,
    strict: false,
  });

  const schema = {
    type: ["object", "null"],
    additionalProperties: {
      type: "object",
      properties: {
        type: { enum: ["select"] },
        label: { type: "string" },
        values: {
          type: "object",
          minProperties: 1,
          additionalProperties: {
            type: "object",
            properties: {
              label: { type: "string" },
              price: { type: "number" },
            },
            required: ["label", "price"],
            additionalProperties: false,
          },
        },
      },
      required: ["type", "label", "values"],
      additionalProperties: false,
    },
  };

  const validate = ajv.compile(schema);

  const options = e.record?.get("options");

  // Allow empty / null
  if (!options) {
    e.next();
    return;
  }

  let options_obj;

  // Catch invalid JSON
  try {
    options_obj = JSON.parse(options);
  } catch {
    throw new BadRequestError("Options must be valid JSON");
  }

  const valid = validate(options_obj);

  if (!valid) {
    //@ts-ignore
    const messages = validate.errors.map((err) => {
      return (err.instancePath || "root") + ": " + err.message;
    });

    throw new BadRequestError("Invalid options: " + messages.join("; "));
  }

  e.next();
}, "products");
