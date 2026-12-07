/**
 * Surface classes for Office Calendar schedule tab cards and controls.
 */

export const SCHEDULE_CARD = 'overflow-hidden rounded-2xl border border-gray-200 bg-white'

/** Horizontal inset for schedule card header, legend, and grid (matches filter bar on small screens). */
export const SCHEDULE_CARD_INSET_X = 'px-4 sm:px-[22px]'

export const SCHEDULE_MOTION =
  'transition-[filter,background-color,border-color] duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hrms-focus'

export const SCHEDULE_NAV_BTN =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-[10px] border border-gray-300 bg-white text-hrms-navy hover:brightness-[0.96]'

export const SCHEDULE_CELL_SELECTED =
  'z-[1] bg-hrms-lavender ring-2 ring-inset ring-hrms-primary shadow-[inset_0_0_0_1px] shadow-hrms-primary/20'

export const SCHEDULE_AGENDA_HEADER =
  'border-b border-gray-200 bg-gradient-to-r from-white to-indigo-50'