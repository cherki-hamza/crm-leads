export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SALESPERSON = 'SALESPERSON',
}

export enum LeadStatus {
  NEW = 'NEW',
  CONTACTED = 'CONTACTED',
  FOLLOW_UP = 'FOLLOW_UP',
  QUOTATION_SENT = 'QUOTATION_SENT',
  NEGOTIATION = 'NEGOTIATION',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

export enum LostReason {
  PRICE_TOO_HIGH = 'price_too_high',
  NO_RESPONSE = 'no_response',
  COMPETITOR = 'competitor',
  NOT_INTERESTED = 'not_interested',
  OTHER = 'other',
}

export enum LeadSource {
  WEBSITE = 'WEBSITE',
  INSTAGRAM = 'INSTAGRAM',
  FACEBOOK_ADS = 'FACEBOOK_ADS',
  GOOGLE_ADS = 'GOOGLE_ADS',
  REFERRAL = 'REFERRAL',
  WALK_IN = 'WALK_IN',
  PHONE = 'PHONE',
  OTHER = 'OTHER',
}

export enum AssignmentStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

export enum TaskStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
}

export enum ActivityType {
  CREATED = 'CREATED',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ASSIGNMENT = 'ASSIGNMENT',
  NOTE = 'NOTE',
  CALL = 'CALL',
  TASK = 'TASK',
  QUOTATION = 'QUOTATION',
  FILE_UPLOAD = 'FILE_UPLOAD',
}

export enum NotificationType {
  ASSIGNMENT = 'ASSIGNMENT',
  ASSIGNMENT_UPDATE = 'ASSIGNMENT_UPDATE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  QUOTATION = 'QUOTATION',
  TASK = 'TASK',
}
