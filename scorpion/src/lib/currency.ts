const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    // optional:
    // maximumFractionDigits: 2,
});

export function formatCurrency(value: number | string | null | undefined) {
    if (value === null || value === undefined || value === "") return "₹0.00";

    const num = typeof value === "number" ? value : Number(value);

    if (!Number.isFinite(num)) return "₹0.00";

    return inrFormatter.format(num);
}