import { Database } from './database.types'

export type Tables = Database['public']['Tables']

export type Customer = Tables['customers']['Row']
export type Transaction = Tables['transactions']['Row']
export type ChakiSettings = Tables['settings']['Row']
export type ManualUdhar = Tables['manual_udhars']['Row']
