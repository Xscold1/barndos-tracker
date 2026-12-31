import { ACTIVE_DRAFTING_STATUSES } from '../deadlines/deadlineModel.js'

export function transitionNeedsReason(type, from, to) {
  return (['Done', 'Not Needed'].includes(from) && !['Done', 'Not Needed'].includes(to))
    || (['cp', 'bp'].includes(type) && from === 'For Client Review' && ACTIVE_DRAFTING_STATUSES.includes(to))
}

// Shortcuts open the version-checked editor; they never save immediately.
export function clientReviewActions(type, status) {
  if (!['cp', 'bp'].includes(type)) return []
  if (status === 'For Client Review') return [{ label: 'Client requested changes', status: 'Revision Requested' }, { label: 'Client approved', status: 'Done' }]
  if (status === 'Done') return [{ label: 'Reopen for revision', status: 'Revision Requested' }]
  if (status === 'Not Needed') return [{ label: 'Reopen work', status: 'Waiting' }]
  return [
    ...(status === 'Revision Requested' ? [{ label: 'Resume drafting', status: 'In Progress' }] : []),
    { label: 'Record sent to client', status: 'For Client Review' },
  ]
}

export function progressActions(type, status) {
  const handoffs = clientReviewActions(type, status)
  if (status === 'For Client Review') return handoffs.length ? handoffs : [
    { label: 'Client approved', status: 'Done' },
    { label: 'Client requested changes', status: 'Revision Requested' },
  ]
  if (status === 'Done' || status === 'Not Needed') return handoffs.length ? handoffs : [{ label: 'Reopen work', status: 'Waiting' }]
  if (status === 'Waiting') return [{ label: 'Start work', status: 'In Progress' }]
  if (status === 'Revision Requested') return [{ label: 'Resume work', status: 'In Progress' }]
  return [
    ...(status === 'In Progress' ? [{ label: 'Ready for team review', status: 'For Review' }] : []),
    ...handoffs,
    { label: 'Mark done', status: 'Done' },
  ]
}
