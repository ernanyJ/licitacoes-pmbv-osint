export function normalizeCnpjDigits(input: string): string {
    return input.replace(/\D/g, "");
}
