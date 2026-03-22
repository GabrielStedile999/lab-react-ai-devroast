export const homeCodeSample = `function calculateTotal(items) {
  var total = 0;

  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }

  if (total > 100) {
    console.log("discount applied");
    total = total * 0.9;
  }

  // TODO: handle tax calculation
  // TODO: handle currency conversion

  return total;
}`;

export const homeStats = {
  subtitle:
    "// drop your code below and we'll rate it - brutally honest or full roast mode",
  toggleHint: "// maximum sarcasm enabled",
};
