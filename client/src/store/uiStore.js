import { create } from 'zustand'

/**
 * uiStore — lightweight global UI state
 * Used so the Daily Challenge modal can be opened from any page/component
 * without prop-drilling onOpenChallenge through every page.
 */
const useUIStore = create((set) => ({
  showDailyChallenge: false,
  openDailyChallenge:  () => set({ showDailyChallenge: true }),
  closeDailyChallenge: () => set({ showDailyChallenge: false }),
}))

export default useUIStore
