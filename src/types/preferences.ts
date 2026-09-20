/**
 * Account-wide preferences, independent of Sessions and Players. Currently
 * holds only custom currencies; the shape is deliberately small and flat so
 * new preference fields can be added later without a restructure.
 */
export interface UserPreferences {
  customCurrencies: string[]
}

export function createEmptyPreferences(): UserPreferences {
  return { customCurrencies: [] }
}
