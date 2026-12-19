export type ApiErrorBody = {
  message?: string;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody;
  /** True when the HTTP client aborted (app backgrounded, navigation, or timeout). */
  canceled: boolean;

  constructor(status: number, body: ApiErrorBody, canceled = false) {
    super(body.message ?? `Request failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.canceled = canceled;
  }

  firstError(): string {
    if (this.body.errors) {
      const first = Object.values(this.body.errors)[0]?.[0];
      if (first) return first;
    }
    return this.message;
  }
}

export type AuthUser = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  user_type: string;
  status: boolean;
  profile?: {
    date_of_birth: string | null;
    age_verified: boolean;
    chat_nickname: string | null;
    marketing_consent: boolean;
  } | null;
};

export type WineVariant = {
  id: number;
  sku: string | null;
  vintage: string | null;
  volume_ml: number | null;
  packaging_type: string | null;
  selling_price: number;
  currency: string;
  stock_quantity: number;
  in_stock: boolean;
  status: boolean;
};

export type Wine = {
  id: number;
  name: string;
  description: string | null;
  alcohol_percentage: number | null;
  body: string | null;
  sweetness: string | null;
  tasting_notes: string | null;
  food_pairing: string | null;
  is_featured: boolean;
  status: boolean;
  currency: string;
  price_from: number | null;
  price_to: number | null;
  total_stock: number;
  in_stock: boolean;
  average_rating: number | null;
  reviews_count: number;
  category?: { id: number; name: string } | null;
  brand?: { id: number; name: string } | null;
  region?: { id: number; name: string } | null;
  primary_image?: { id?: number | null; image_path?: string | null; url?: string | null; is_primary: boolean } | null;
  images?: { id?: number; image_path?: string | null; url?: string | null; is_primary?: boolean }[];
  variants?: WineVariant[];
};

export type CartItem = {
  id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
  currency: string;
  variant: {
    id: number;
    sku: string | null;
    volume_ml: number | null;
    selling_price: number;
    stock_quantity: number;
    wine: {
      id: number;
      name: string;
      image_path?: string | null;
    } | null;
  } | null;
};

export type Cart = {
  id: number;
  status: string;
  currency: string;
  item_count: number;
  subtotal: number;
  items: CartItem[];
};

export type Address = {
  id: number;
  label: string;
  province: string;
  city: string;
  area: string | null;
  address_line: string;
  latitude?: number | null;
  longitude?: number | null;
  place_id?: string | null;
  formatted_address?: string | null;
  landmark?: string | null;
  delivery_instructions?: string | null;
  is_default: boolean;
};

export type DeliveryEstimate = {
  available: boolean;
  message?: string;
  currency: string;
  branch?: { id: number; name: string; code?: string | null };
  delivery?: { zone: string; zone_id: number; distance_km: number; fee: number };
};

export type DeliveryZone = {
  id: number;
  name: string;
  delivery_fee: number;
  currency: string;
  areas?: string[];
  estimated_delivery_minutes_min?: number | null;
  estimated_delivery_minutes_max?: number | null;
};

export type DeliveryTimeSlot = {
  id: number;
  label: string;
  start_time: string;
  end_time: string;
  sort_order: number;
};

export type Order = {
  id: number;
  order_number: string;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  vat_amount: number;
  total_amount: number;
  currency: string;
  payment_status: string;
  order_status: string;
  can_cancel?: boolean;
  delivery_address: string;
  delivery_date?: string | null;
  delivery_notes?: string | null;
  warehouse?: { id: number; name: string; code?: string | null } | null;
  delivery_zone?: { id: number; name: string; delivery_fee: number } | null;
  delivery_time_slot?: { id: number; label: string } | null;
  items?: Array<{
    id: number;
    quantity: number;
    unit_price: number;
    subtotal: number;
    variant?: {
      id: number;
      sku: string | null;
      volume_ml: number | null;
      wine?: { id: number; name: string } | null;
    } | null;
  }>;
  delivery?: {
    id: number;
    status: string;
    delivery_notes: string | null;
  } | null;
  created_at?: string;
};

export type Payment = {
  id: number;
  transaction_reference: string;
  external_id: string | null;
  amount: number;
  currency: string;
  status: string;
  provider_status: string | null;
  phone: string | null;
  mock?: boolean;
  instructions?: string | null;
};

export type Package = {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  package_type: string;
  pricing_type: string;
  base_price: number;
  display_price: string;
  currency: string;
  min_guests: number | null;
  max_guests: number | null;
  duration_minutes: number | null;
  cover_image: string | null;
  category?: { id: number; name: string } | null;
  location_mode?: 'at_customer' | 'at_venue';
  venue?: PackageVenue | null;
  requirements?: {
    chef: boolean;
    date_time: boolean;
    location: boolean;
    guest_count: boolean;
    chef_selection_mode: string;
  };
  included_items?: Array<{
    id: number;
    type: string;
    label: string;
    quantity: number;
    included: boolean;
  }>;
  menus?: Array<{
    id: number;
    name: string;
    description: string | null;
    starter: string | null;
    main_course: string | null;
    dessert: string | null;
    is_default: boolean;
  }>;
  addons?: Array<{
    id: number;
    name: string;
    description: string | null;
    price: number;
    currency: string;
  }>;
  fixed_chef?: { id: number; name: string; rating: number | null } | null;
};

export type PackageVenue = {
  name: string;
  address_line: string;
  area?: string | null;
  city?: string | null;
  province?: string | null;
  directions?: string | null;
  formatted_address: string;
};

export type Chef = {
  id: number;
  name: string;
  bio: string | null;
  photo: string | null;
  rating: number | null;
  status: string;
};

export type ExperienceBooking = {
  id: number;
  booking_number: string;
  package_id: number;
  package_name: string;
  guests: number;
  booking_date: string | null;
  start_time: string | null;
  end_time: string | null;
  subtotal: number;
  addons_total: number;
  total: number;
  currency: string;
  payment_status: string;
  status: string;
  can_cancel?: boolean;
  assignment_status?: string;
  location_notes?: string | null;
  fulfilment_location_mode?: 'at_customer' | 'at_venue';
  venue_display?: string | null;
  chef?: { id: number; name: string } | null;
  menu?: { id: number; name: string } | null;
  addons?: Array<{ name: string; quantity: number; price: number }>;
  created_at?: string;
};

export type ChatRoom = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

export type ChatMessage = {
  id: number;
  body: string;
  created_at: string;
  user?: { id: number; name: string; chat_nickname?: string | null } | null;
  author?: { id: number; display_name: string };
};

export type CommunityAuthor = {
  id: number;
  display_name: string;
};

export type CommunityPostWine = {
  id: number;
  name: string;
  currency: string;
  price_from: number | null;
  image_path: string | null;
  brand?: { name: string } | null;
};

export type CommunityPost = {
  id: number;
  content: string | null;
  post_type: string;
  author?: CommunityAuthor | null;
  wine?: CommunityPostWine | null;
  room?: { id: number; name: string; slug: string } | null;
  media?: Array<{ id: number; image_path: string }>;
  reactions_count?: number;
  comments_count?: number;
  liked_by_me?: boolean;
  created_at: string;
};

export type CommunityComment = {
  id: number;
  body: string;
  parent_id: number | null;
  author?: CommunityAuthor | null;
  replies?: CommunityComment[];
  created_at: string;
};

export type CommunityProfile = {
  id: number;
  display_name: string;
  bio?: string;
  posts_count?: number;
};

export type InboxConversation = {
  id: number;
  other_user?: { id: number; display_name: string } | null;
  last_message?: {
    body: string | null;
    image_path?: string | null;
    created_at: string;
    author_id: number;
  } | null;
  last_message_at?: string | null;
  has_unread?: boolean;
};

export type InboxMessage = {
  id: number;
  body: string | null;
  image_path?: string | null;
  author?: { id: number; display_name: string } | null;
  created_at: string;
};

export type WineReview = {
  id: number;
  wine_id: number;
  rating: number;
  comment: string | null;
  user?: { id: number; name: string } | null;
  created_at?: string;
};

export type WineCategory = {
  id: number;
  name: string;
  slug?: string;
  image?: string | null;
  image_url?: string | null;
};

export type Promotion = {
  id: number;
  name: string;
  type: string;
  value: number;
  start_date: string | null;
  end_date: string | null;
  status: boolean;
};

export type AppNotification = {
  id: string;
  type: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string | null;
};

export type PackageQuote = {
  pricing_type: string;
  currency: string;
  guests: number;
  base_price?: number;
  base_total: number;
  addons_total: number;
  total: number;
  requires_quote: boolean;
  display_price: string;
  addons: Array<{
    addon_id: number;
    name: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
};
