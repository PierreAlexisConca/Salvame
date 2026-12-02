export type ToastNotification =
  | { type: 'success'; message: string }
  | { type: 'error'; message: string }
  | { type: 'info'; message: string }
  | null;
