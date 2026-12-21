export const LISTING_BUCKET = "camflea-listings";
export const MESSAGE_PHOTOS_BUCKET = "message-photos";
export const REPORT_PHOTO_BUCKET = "report-photo";

export const PROFILE_PROJECTION =
  "user_id,first_name,last_name,school,program,year_level,profile_image,bio,is_banned,created_at,updated_at";

export const PUBLIC_PROFILE_PROJECTION =
  "user_id,first_name,last_name,school,program,year_level,profile_image,bio";

export const LISTING_PROJECTION =
  "id,title,description,category,condition,meeting_place,price_type,price,price_min,price_max,photos,seller_id,status,is_pinned,is_verified,created_at,updated_at";

export const TRANSACTION_PROJECTION =
  "id,buyer_id,seller_id,listing_id,status,cancellation_reason,listing_title_snapshot,price_type_snapshot,price_snapshot,price_min_snapshot,price_max_snapshot,created_at,updated_at";

export const NOTIFICATION_PROJECTION =
  "id,recipient_id,sender_id,listing_id,kind,content,is_read,created_at,updated_at";

export const MESSAGE_PROJECTION =
  "id,listing_id,sender_id,recipient_id,body,attachments,is_read,created_at,updated_at";

export const REPORT_PROJECTION =
  "id,reporter_id,listing_id,reported_user_id,reason,details,attachments,status,created_at,updated_at";
