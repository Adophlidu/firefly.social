const activeAddresses = new Set<string>();

export function setPerpsNotificationsActive(address: string, active: boolean) {
    if (active) activeAddresses.add(address.toLowerCase());
    else activeAddresses.delete(address.toLowerCase());
}

export function arePerpsNotificationsActive(address?: string) {
    return !!address && activeAddresses.has(address.toLowerCase());
}
