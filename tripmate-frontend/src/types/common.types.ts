export type ID = string | number

export const UserRole = {
  CUSTOMER: 'customer',
  PARTNER_RESTAURANT: 'partner_restaurant',
  PARTNER_HOTEL: 'partner_hotel',
  PARTNER_HOTEL_RESTAURANT: 'partner_hotel_restaurant',
  GUEST: 'guest',
  HOST: 'host',
  ADMIN: 'admin',
} as const

export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export interface Money {
  amount: number
  currency: string
}

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

