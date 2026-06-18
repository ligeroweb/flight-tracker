import { createEventLogHandler } from '@/lib/event-logger';

export const POST = createEventLogHandler({
  label: 'TRACKING LOG',
  errorMessage: 'Failed to log event',
});
