// import { json } from "@remix-run/node";
// import prisma from "../db.server";
// const corsHeaders = {
//   "Access-Control-Allow-Origin": "*", // Allows any domain. For better security, replace "*" with your store URL.
//   "Access-Control-Allow-Methods": "POST, OPTIONS",
//   "Access-Control-Allow-Headers": "Content-Type, Authorization",
// };
// export const loader = async ({ request }) => {
//   if (request.method === "OPTIONS") {
//     return new Response(null, {
//       status: 204,
//       headers: corsHeaders,
//     });
//   }
//   return json({}, { status: 404 }); // Return 404 for standard GET requests if not used
// };
// const getPriceOfTheStandardProduct = (
//   product,
//   inputs,
//   settings,
//   userInputOptions = []
// ) => {
//   const { height, width, depth, quantity  } = inputs;
//   let  left_depth,right_depth,left_width,right_width=0;


//   if(inputs.leftDepth){
//    left_depth=inputs.leftDepth;
//   }
//     if(inputs.leftWidth){
//    left_width=inputs.leftWidth;
//   }
//     if(inputs.rightDepth){
//    right_depth=inputs.rightDepth;
//   }
//   if(inputs.rightWidth){
//    right_width=inputs.rightWidth;
//   }

//   const settingMap = settings.reduce((acc, s) => {
//     acc[s.slug] = Number(s.value);
//     return acc;
//   }, {});

//   const doorStyleEntry = product.doorStyles.find(
//     (ds) => ds.doorStyleId === inputs.door_style.id
//   );

//   if (!doorStyleEntry) {
//     throw new Error("Invalid door style");
//   }

//   const doorStyle = doorStyleEntry.doorStyle;
//   const doorCost = Number(doorStyle.price);

//   const selectedColor = doorStyle.colors?.find(
//     (c) => c.id === inputs.door_color.id
//   );
//   const colorCost = Number(selectedColor?.surcharge || 0);

//   const selectedFinish = doorStyle.finishes?.find(
//     (f) => f.id === inputs.door_finish.id
//   );
//   const finishCost = Number(selectedFinish?.price || 0);

//   const evalFormula = (formula, context) => {
//     const keys = Object.keys(context);
//     const values = Object.values(context);

//     const result = Function(
//       ...keys,
//       `"use strict"; return (${formula});`
//     )(...values);

//     if (typeof result !== "number" || Number.isNaN(result)) {
//       throw new Error(`Invalid formula result: ${formula}`);
//     }

//     return result;
//   };

//   let componentTotal = 0;

//   for (const component of product.components) {
//     const context = {
//       height,
//       width,
//       depth,
//       quantity,
//       left_depth,right_depth,left_width,right_width,
//       mat_rate_per_sqm: settingMap.mat_rate_per_sqm,
//       door_cost: doorCost,
//       color_cost: colorCost,
//       finish_cost: finishCost
//     };

//     componentTotal += evalFormula(component.formula, context);
//   }

//   let hardwareTotal = 0;

//   for (const req of product.hardwareRequirements || []) {
//     for (const opt of req.options || []) {
//       const base =
//         Number(opt.hardwareProduct.price) * Number(req.quantity);

//       const markup = settingMap.hardware_markup || 0;
//       const discount = settingMap.hardware_discount || 0;

//       const withMarkup = base + (base * markup) / 100;
//       const final = withMarkup - (withMarkup * discount) / 100;

//       hardwareTotal += final;
//     }
//   }

//   const assemblyCost = product.assembly
//     ? Number(product.complete_assembly_charge)
//     : 0;

//   const carcassCost = Number(product.carcass_charge || 0);

//   const subtotal =
//     componentTotal +
//     hardwareTotal +
//     assemblyCost +
//     carcassCost;

//   const weightMultiplier = settingMap.weight_multiplier || 1;
//   const adjustmentFactor = settingMap.adjustment_factor || 1;

//   const total = subtotal * weightMultiplier * adjustmentFactor;

//   return {
//     breakdown: {
//       components: componentTotal,
//       hardware: hardwareTotal,
//       assembly: assemblyCost,
//       carcass: carcassCost
//     },
//     subtotal,
//     total
//   };
// };

// /* Remix action */
// export const action = async ({ request }) => {
//     const corsHeaders = {
//     "Access-Control-Allow-Origin": "*", // You can restrict this to specific origin later
//     "Access-Control-Allow-Methods": "GET, OPTIONS",
//     "Access-Control-Allow-Headers": "Content-Type",
//   };

//   if (request.method !== "POST") {
//     return json({ error: "Method not allowed" }, { status: 405 });
//   }

//   try {
//     const body = await request.json();
//     const { productId, inputs, userInputOptions } = body;

//     const product = await prisma.product.findFirst({
//       where: { id: Number(productId) },
//       include: {
//         doorStyles: {
//           include: {
//             doorStyle: {
//               include: {
//                 colors: true,
//                 finishes: true
//               }
//             }
//           }
//         },
//         components: true,
//         hardwareRequirements: {
//           include: {
//             hardwareType: true,
//             options: {
//               include: {
//                 brand: true,
//                 hardwareProduct: {
//                   include: {
//                     brand: true,
//                     hardware_type: true
//                   }
//                 }
//               }
//             }
//           }
//         },
//         productOptions: {
//           include: { values: true }
//         }
//       }
//     });

//     if (!product) {
//       return json(
//         { success: false, message: "Product not found" },
//         { status: 404,headers: corsHeaders, }
//       );
//     }

//     const settings = await prisma.pricing.findMany();

//     const result = getPriceOfTheStandardProduct(
//       product,
//       inputs,
//       settings,
//       userInputOptions
//     );

//     return json({ success: true, data: result },{ headers: corsHeaders, status: 200 });
//   } catch (error) {
//     console.log(error)
//     return json(
//       {
//         success: false,
//         message: error.message || "Calculation failed"
//       },
//       { status: 400,headers: corsHeaders, }
//     );
//   }
// };



import { json } from "@remix-run/node";
import prisma from "../db.server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // Allows any domain. For better security, replace "*" with your store URL.
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export const loader = async ({ request }) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }
  return json({}, { status: 404 });
};

const getPriceOfTheStandardProduct = (
  product,
  inputs,
  settings,
  userInputOptions = [],
  assembly,
) => {
  // 1. Removed 'quantity' from here, so we don't use the user input
  const { height, width, depth } = inputs;
  
  let left_depth, right_depth, left_width, right_width = 0;

  if (inputs.leftDepth) {
    left_depth = inputs.leftDepth;
  }
  if (inputs.leftWidth) {
    left_width = inputs.leftWidth;
  }
  if (inputs.rightDepth) {
    right_depth = inputs.rightDepth;
  }
  if (inputs.rightWidth) {
    right_width = inputs.rightWidth;
  }

  const settingMap = settings.reduce((acc, s) => {
    acc[s.slug] = Number(s.value);
    return acc;
  }, {});

  const doorStyleEntry = product.doorStyles.find(
    (ds) => ds.doorStyleId === inputs.door_style.id
  );

  if (!doorStyleEntry) {
    throw new Error("Invalid door style");
  }

  const doorStyle = doorStyleEntry.doorStyle;
  const doorCost = Number(doorStyle.price);

  const selectedColor = doorStyle.colors?.find(
    (c) => c.id === inputs.door_color.id
  );
  const colorCost = Number(selectedColor?.surcharge || 0);

  const selectedFinish = doorStyle.finishes?.find(
    (f) => f.id === inputs.door_finish.id
  );
  const finishCost = Number(selectedFinish?.price || 0);

  const evalFormula = (formula, context) => {
    const keys = Object.keys(context);
    const values = Object.values(context);

    const result = Function(
      ...keys,
      `"use strict"; return (${formula});`
    )(...values);

    if (typeof result !== "number" || Number.isNaN(result)) {
      throw new Error(`Invalid formula result: ${formula}`);
    }

    return result;
  };

  let componentTotal = 0;

  for (const component of product.components) {
    // 2. We now take the quantity specifically from the component definition in the DB
    const componentQuantity = Number(component.quantity) || 1;

    const context = {
      height,
      width,
      depth,
      quantity: componentQuantity, // Used here instead of input
      left_depth,
      right_depth,
      left_width,
      right_width,
      mat_rate_per_sqm: settingMap.mat_rate_per_sqm,
      door_cost: doorCost,
      color_cost: colorCost,
      finish_cost: finishCost,
    };

    componentTotal += evalFormula(component.formula, context);
  }

  let hardwareTotal = 0;

  for (const req of product.hardwareRequirements || []) {
    for (const opt of req.options || []) {
      // Note: This was already using req.quantity from the DB, so it remains correct
      const base =
        Number(opt.hardwareProduct.price) * Number(req.quantity);

      const markup = settingMap.hardware_markup || 0;
      const discount = settingMap.hardware_discount || 0;

      const withMarkup = base + (base * markup) / 100;
      const final = withMarkup - (withMarkup * discount) / 100;

      hardwareTotal += final;
    }
  }
 let assemblyCost=0; 
  if(assembly){
    if(assembly=="carcass"){
      assemblyCost=product.carcass_charge || 0
    }
    else{
    assemblyCost=product.complete_assembly_charge
    }
  }



  const subtotal =
    componentTotal +
    hardwareTotal +
    assemblyCost 

  const weightMultiplier = settingMap.weight_multiplier || 1;
  const adjustmentFactor = settingMap.adjustment_factor || 1;

  const total = subtotal * weightMultiplier * adjustmentFactor;

  return {
    breakdown: {
      components: componentTotal,
      hardware: hardwareTotal,
      assembly: Number(assemblyCost),
    },
    subtotal,
    total,
  };
};

/* Remix action */
export const action = async ({ request }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const body = await request.json();
    const { productId, inputs, userInputOptions,assembly } = body;
    const product = await prisma.product.findFirst({
      where: { id: Number(productId) },
      include: {
        doorStyles: {
          include: {
            doorStyle: {
              include: {
                colors: true,
                finishes: true,
              },
            },
          },
        },
        components: true, // Ensure this includes the 'quantity' field
        hardwareRequirements: {
          include: {
            hardwareType: true,
            options: {
              include: {
                brand: true,
                hardwareProduct: {
                  include: {
                    brand: true,
                    hardware_type: true,
                  },
                },
              },
            },
          },
        },
        productOptions: {
          include: { values: true },
        },
      },
    });

    if (!product) {
      return json(
        { success: false, message: "Product not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    const settings = await prisma.pricing.findMany();

    const result = getPriceOfTheStandardProduct(
      product,
      inputs,
      settings,
      userInputOptions,
      assembly,
    );

    return json(
      { success: true, data: result },
      { headers: corsHeaders, status: 200 }
    );
  } catch (error) {
    console.log(error);
    return json(
      {
        success: false,
        message: error.message || "Calculation failed",
      },
      { status: 400, headers: corsHeaders }
    );
  }
};