export const WS_TOPICS = {
  examScheduled:'/user/topic/exam-scheduled',
  examOutcome:'/user/topic/exam-outcome',
  examAppealScheduled:'/user/topic/exam-appeal-scheduled',
  courseProfessorChanged:'/user/topic/course-professor-changed',
  degreeChangeSubmitted:'/user/topic/degree-change-submitted',
  degreeChangeEvaluated:'/user/topic/degree-change-evaluated',
  creditRecognitionOpened:'/user/topic/credit-recognition-opened',
  creditRecognitionEvaluated:'/user/topic/credit-recognition-evaluated',
  facultyNews:'/user/topic/faculty-news',
  passwordReset:'/user/topic/password-reset',
  passwordChanged:'/user/topic/password-changed',
  userRegistered:'/user/topic/user-registered',
  userDeleted:'/user/topic/user-deleted',
  accountLocked:'/user/topic/account-locked',
  accountUnlocked:'/user/topic/account-unlocked',
  studyPlanUpdate:'/user/topic/study-plan-updated',
  examAppealBooked:'/user/topic/exam-appeal-booked',
  examAppealBookingCancelled:'/user/topic/exam-appeal-booking-cancelled',
  examOutcomeResolved:'/user/topic/exam-outcome-resolved',
  examinationAccepted:'/user/topic/examination-accepted',
  /** Backend fallback for an event type without its own topic (web-socket-topics.json). */
  notifications:'/user/topic/notifications'
} as const;

export const WS_ENDPOINT = '/api/v1/ws';

