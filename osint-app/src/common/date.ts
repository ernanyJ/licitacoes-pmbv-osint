function toIsoStringOrEmpty(
    v: Date | string | null | undefined,
): string {
    if (v == null) return "";
    if (v instanceof Date) return v.toISOString();
    return String(v);
}

export { toIsoStringOrEmpty };