const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  partner_restaurant: 'Restaurant Partner',
  partner_hotel: 'Hotel Partner',
  partner_hotel_restaurant: 'Hotel & Restaurant Partner',
  admin: 'Admin',
  guest: 'Guest',
  host: 'Host',
}

export function formatRoleLabel(role?: string): string {
  if (!role) return 'Member'
  return ROLE_LABELS[role] ?? role
}

export function getUserInitials(name?: string, email?: string): string {
  const trimmed = name?.trim()
  if (trimmed) {
    const parts = trimmed.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return parts[0].slice(0, 2).toUpperCase()
  }
  if (email?.trim()) {
    return email.trim().slice(0, 2).toUpperCase()
  }
  return 'U'
}

