import { createEventLogHandler } from '@/lib/event-logger';

export const POST = createEventLogHandler({
  label: 'FEEDBACK LOG',
  errorMessage: 'Failed to submit feedback',
});
