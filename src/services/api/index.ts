import { File } from 'expo-file-system';

import { apiFormRequest, apiRequest } from '@/services/api/client';

export { getApiBaseUrl, isBenignApiCancellation } from '@/services/api/client';
import type {
  AuthUser,
  Cart,
  ChatMessage,
  ChatRoom,
  CommunityComment,
  CommunityPost,
  CommunityProfile,
  InboxConversation,
  InboxMessage,
  Chef,
  ExperienceBooking,
  Order,
  Package,
  PackageQuote,
  Payment,
  Wine,
  WineCategory,
  WineReview,
  Promotion,
  AppNotification,
} from '@/services/api/types';

type Paginated<T> = {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
};

export const pushApi = {
  register: (expo_push_token: string, platform?: string) =>
    apiRequest<{ message: string }>('/push-devices', {
      body: { expo_push_token, platform },
    }),
  unregister: (expo_push_token: string) =>
    apiRequest<{ message: string }>('/push-devices', {
      method: 'DELETE',
      body: { expo_push_token },
    }),
};

export const authApi = {
  requestOtp: (phone: string) =>
    apiRequest<{ message: string }>('/auth/otp/request', {
      auth: false,
      body: { phone },
    }),

  register: (payload: {
    phone: string;
    otp?: string;
    pin: string;
    pin_confirmation: string;
    name: string;
    date_of_birth: string;
    chat_nickname?: string;
    accept_terms: boolean;
    accept_privacy: boolean;
    terms_version?: string;
    privacy_version?: string;
  }) =>
    apiRequest<{ message: string; token: string; user: AuthUser }>('/auth/register', {
      auth: false,
      body: payload,
    }),

  login: (phone: string, pin: string) =>
    apiRequest<{ message: string; token: string; user: AuthUser }>('/auth/login', {
      timeoutMs: 20_000,
      auth: false,
      body: { phone, pin },
    }),

  me: () => apiRequest<{ data: AuthUser } | AuthUser>('/auth/me'),

  logout: () => apiRequest<{ message: string }>('/auth/logout'),

  deleteAccount: (payload: { pin: string; confirm: boolean }) =>
    apiRequest<{ message: string }>('/auth/account', { method: 'DELETE', body: payload }),

  requestPinReset: (phone: string) =>
    apiRequest<{ message: string }>('/auth/pin/reset/request', { auth: false, body: { phone } }),

  resetPin: (payload: { phone: string; otp?: string; pin: string; pin_confirmation: string }) =>
    apiRequest<{ message: string }>('/auth/pin/reset', { auth: false, body: payload }),
};

export const legalApi = {
  summary: () =>
    apiRequest<{ legal: { terms_version: string; privacy_version: string; app_name: string } }>(
      '/legal',
      { auth: false },
    ),
  show: (document: string) =>
    apiRequest<{
      document: {
        document: string;
        version: string;
        title: string;
        content: string;
        updated_label: string;
      };
    }>(`/legal/${document}`, { auth: false }),
};

export const catalogApi = {
  categories: () => apiRequest<{ data: WineCategory[] }>('/categories', { auth: false }),

  listWines: (params?: { q?: string; page?: number; category_id?: number }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.page) query.set('page', String(params.page));
    if (params?.category_id) query.set('category_id', String(params.category_id));
    const suffix = query.toString() ? `?${query}` : '';
    return apiRequest<Paginated<Wine>>(`/wines${suffix}`, { auth: false });
  },

  featured: () => apiRequest<{ data: Wine[] }>('/wines/featured', { auth: false }),

  topRated: () => apiRequest<{ data: Wine[] }>('/wines/top-rated', { auth: false }),

  showWine: (id: number) => apiRequest<{ data: Wine }>(`/wines/${id}`, { auth: false }),

  wineReviews: (wineId: number) =>
    apiRequest<{ data: WineReview[] }>(`/wines/${wineId}/reviews`, { auth: false }),

  upsertReview: (wineId: number, payload: { rating: number; comment?: string }) =>
    apiRequest<{ message: string; review: WineReview }>(`/wines/${wineId}/reviews`, {
      method: 'PUT',
      body: payload,
    }),

  deleteReview: (wineId: number) =>
    apiRequest<{ message: string }>(`/wines/${wineId}/reviews`, { method: 'DELETE' }),

  promotions: () => apiRequest<{ data: Promotion[] }>('/promotions', { auth: false }),
};

export const cartApi = {
  get: () => apiRequest<{ data: Cart } | Cart>('/cart'),
  addItem: (wine_variant_id: number, quantity: number) =>
    apiRequest<{ message: string; cart: Cart }>('/cart/items', {
      body: { wine_variant_id, quantity },
    }),
  updateItem: (itemId: number, quantity: number) =>
    apiRequest<{ message: string; cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: { quantity },
    }),
  removeItem: (itemId: number) =>
    apiRequest<{ message: string; cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'DELETE',
    }),
  clear: () => apiRequest<{ message: string; cart: Cart }>('/cart', { method: 'DELETE' }),
};

export const profileApi = {
  show: () => apiRequest<{ data: AuthUser } | AuthUser>('/profile'),

  update: (payload: {
    name?: string;
    email?: string | null;
    date_of_birth?: string;
    chat_nickname?: string | null;
    marketing_consent?: boolean;
  }) => apiRequest<{ message: string; user: AuthUser }>('/profile', { method: 'PATCH', body: payload }),
};

export const wishlistApi = {
  list: () => apiRequest<{ data: Wine[] }>('/wishlist'),
  add: (wineId: number) => apiRequest<{ message: string }>(`/wishlist/${wineId}`, { method: 'POST' }),
  remove: (wineId: number) => apiRequest<{ message: string }>(`/wishlist/${wineId}`, { method: 'DELETE' }),
};

export const notificationsApi = {
  list: () => apiRequest<{ data: AppNotification[] }>('/notifications'),
  markRead: (id: string) => apiRequest<{ message: string }>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest<{ message: string; count: number }>('/notifications/read-all', { method: 'POST' }),
};

export const addressApi = {
  list: () => apiRequest<{ data: import('@/services/api/types').Address[] }>('/addresses'),
  create: (payload: {
    label?: string;
    province: string;
    city: string;
    area?: string;
    address_line: string;
    latitude?: number | null;
    longitude?: number | null;
    place_id?: string;
    formatted_address?: string;
    landmark?: string;
    delivery_instructions?: string;
    is_default?: boolean;
  }) =>
    apiRequest<{ message: string; address: import('@/services/api/types').Address }>('/addresses', {
      body: payload,
    }),

  update: (
    id: number,
    payload: {
      label?: string;
      province?: string;
      city?: string;
      area?: string;
      address_line?: string;
      latitude?: number | null;
      longitude?: number | null;
      place_id?: string;
      formatted_address?: string;
      landmark?: string;
      delivery_instructions?: string;
      is_default?: boolean;
    },
  ) =>
    apiRequest<{ message: string; address: import('@/services/api/types').Address }>(`/addresses/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  remove: (id: number) =>
    apiRequest<{ message: string }>(`/addresses/${id}`, { method: 'DELETE' }),

  deliveryZone: (id: number) =>
    apiRequest<{ zone: import('@/services/api/types').DeliveryZone; delivery_fee: number; currency: string }>(
      `/addresses/${id}/delivery-zone`,
    ),
};

export const checkoutApi = {
  zones: () =>
    apiRequest<{ data: import('@/services/api/types').DeliveryZone[] }>('/delivery-zones', {
      auth: false,
    }),
  timeSlots: () =>
    apiRequest<{ data: import('@/services/api/types').DeliveryTimeSlot[] }>('/delivery-time-slots', {
      auth: false,
    }),
  estimate: (latitude: number, longitude: number) =>
    apiRequest<import('@/services/api/types').DeliveryEstimate>('/delivery/estimate', {
      body: { latitude, longitude },
    }),
  checkout: (payload: {
    address_id: number;
    delivery_date: string;
    delivery_time_slot_id: number;
    promotion_id?: number;
    delivery_notes?: string;
    idempotency_key?: string;
  }) => apiRequest<{ message: string; order: Order }>('/checkout', { body: payload }),
};

export const ordersApi = {
  list: () => apiRequest<Paginated<Order>>('/orders'),
  show: (id: number) => apiRequest<{ data: Order }>(`/orders/${id}`),
  cancel: (id: number) =>
    apiRequest<{ message: string; order: Order }>(`/orders/${id}/cancel`, { method: 'POST' }),
  delivery: (id: number) =>
    apiRequest<{ data: NonNullable<Order['delivery']> }>(`/orders/${id}/delivery`),
};

export const paymentsApi = {
  request: (payload: {
    phone: string;
    amount?: number;
    order_id?: number;
    experience_booking_id?: number;
    payment_method?: string;
    idempotency_key?: string;
  }) => apiRequest<{ message: string; payment: Payment }>('/payments/collections/request', { body: payload }),
  status: (reference: string) => apiRequest<{ data: Payment }>(`/payments/collections/${reference}/status`),
  mockResolve: (reference: string, result: 'successful' | 'failed') =>
    apiRequest<{ message: string; payment: Payment }>(`/payments/collections/${reference}/mock-resolve`, {
      body: { result },
    }),
};

export const experiencesApi = {
  listPackages: (params?: { category_id?: number; type?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.category_id) query.set('category_id', String(params.category_id));
    if (params?.type) query.set('type', params.type);
    if (params?.page) query.set('page', String(params.page));
    const suffix = query.toString() ? `?${query}` : '';
    return apiRequest<Paginated<Package>>(`/packages${suffix}`, { auth: false });
  },

  showPackage: (id: number) => apiRequest<{ data: Package }>(`/packages/${id}`, { auth: false }),

  quotePackage: (id: number, payload: { guests: number; addons?: Array<{ addon_id: number; quantity?: number }> }) =>
    apiRequest<{ quote: PackageQuote }>(`/packages/${id}/quote`, { auth: false, body: payload }),

  listChefs: () => apiRequest<{ data: Chef[] }>('/chefs', { auth: false }),

  createBooking: (
    packageId: number,
    payload: Record<string, unknown>,
  ) =>
    apiRequest<{ message: string; booking: ExperienceBooking }>(`/packages/${packageId}/bookings`, {
      body: payload,
    }),

  cancelBooking: (bookingId: number) =>
    apiRequest<{ message: string; booking: ExperienceBooking }>(
      `/experience-bookings/${bookingId}/cancel`,
      { method: 'POST' },
    ),

  createQuoteRequest: (
    packageId: number,
    payload: {
      guests?: number;
      preferred_date?: string;
      location?: string;
      budget_range?: string;
      requirements?: string;
    },
  ) =>
    apiRequest<{ message: string; quote_request: { request_number: string } }>(
      `/packages/${packageId}/quote-requests`,
      { body: payload },
    ),

  listBookings: () => apiRequest<Paginated<ExperienceBooking>>('/experience-bookings'),

  showBooking: (id: number) => apiRequest<{ data: ExperienceBooking }>(`/experience-bookings/${id}`),
};

export const communityApi = {
  feed: (params?: { room_id?: number; user_id?: number; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.room_id) query.set('room_id', String(params.room_id));
    if (params?.user_id) query.set('user_id', String(params.user_id));
    if (params?.page) query.set('page', String(params.page));
    const suffix = query.toString() ? `?${query}` : '';
    return apiRequest<Paginated<CommunityPost>>(`/community/feed${suffix}`, { auth: false });
  },

  showPost: (postId: number) =>
    apiRequest<{ data: CommunityPost }>(`/community/posts/${postId}`, { auth: false }),

  createPost: (payload: {
    content?: string;
    post_type?: string;
    wine_id?: number;
    chat_room_id?: number;
    imageUri?: string;
    imageName?: string;
    imageType?: string;
  }) => {
    if (payload.imageUri) {
      const formData = new FormData();
      if (payload.content) formData.append('content', payload.content);
      if (payload.post_type) formData.append('post_type', payload.post_type);
      if (payload.wine_id) formData.append('wine_id', String(payload.wine_id));
      if (payload.chat_room_id) formData.append('chat_room_id', String(payload.chat_room_id));
      formData.append('image', new File(payload.imageUri));
      return apiFormRequest<{ message: string; data: CommunityPost }>('/community/posts', formData);
    }

    return apiRequest<{ message: string; data: CommunityPost }>('/community/posts', {
      body: {
        content: payload.content,
        post_type: payload.post_type,
        wine_id: payload.wine_id,
        chat_room_id: payload.chat_room_id,
      },
    });
  },

  deletePost: (postId: number) =>
    apiRequest<{ message: string }>(`/community/posts/${postId}`, { method: 'DELETE' }),

  updatePost: (
    postId: number,
    payload: {
      content?: string;
      post_type?: string;
      wine_id?: number | null;
      imageUri?: string;
      removeImage?: boolean;
    },
  ) => {
    const needsMultipart = payload.imageUri || payload.removeImage;

    if (needsMultipart) {
      const formData = new FormData();
      if (payload.content !== undefined) formData.append('content', payload.content);
      if (payload.post_type) formData.append('post_type', payload.post_type);
      if (payload.wine_id !== undefined && payload.wine_id !== null) {
        formData.append('wine_id', String(payload.wine_id));
      }
      if (payload.wine_id === null) formData.append('wine_id', '');
      if (payload.removeImage) formData.append('remove_image', '1');
      if (payload.imageUri) formData.append('image', new File(payload.imageUri));
      return apiFormRequest<{ message: string; data: CommunityPost }>(
        `/community/posts/${postId}`,
        formData,
        'PATCH',
      );
    }

    return apiRequest<{ message: string; data: CommunityPost }>(`/community/posts/${postId}`, {
      method: 'PATCH',
      body: {
        content: payload.content,
        post_type: payload.post_type,
        wine_id: payload.wine_id,
      },
    });
  },

  toggleLike: (postId: number) =>
    apiRequest<{ liked: boolean; reactions_count: number }>(`/community/posts/${postId}/like`, {
      method: 'POST',
    }),

  reportPost: (postId: number, reason?: string) =>
    apiRequest<{ message: string }>(`/community/posts/${postId}/report`, {
      method: 'POST',
      body: { reason },
    }),

  comments: (postId: number) =>
    apiRequest<{ data: CommunityComment[] }>(`/community/posts/${postId}/comments`, { auth: false }),

  addComment: (postId: number, body: string, parentId?: number) =>
    apiRequest<{ message: string; data: CommunityComment }>(`/community/posts/${postId}/comments`, {
      body: { body, parent_id: parentId },
    }),

  updateComment: (commentId: number, body: string) =>
    apiRequest<{ message: string; data: CommunityComment }>(`/community/comments/${commentId}`, {
      method: 'PATCH',
      body: { body },
    }),

  deleteComment: (commentId: number) =>
    apiRequest<{ message: string }>(`/community/comments/${commentId}`, { method: 'DELETE' }),

  showUser: (userId: number) =>
    apiRequest<{ data: CommunityProfile }>(`/community/users/${userId}`, { auth: false }),

  rooms: () => apiRequest<Paginated<ChatRoom>>('/chat/rooms', { auth: false }),

  messages: (roomId: number, page?: number) => {
    const suffix = page ? `?page=${page}` : '';
    return apiRequest<Paginated<ChatMessage>>(`/chat/rooms/${roomId}/messages${suffix}`, { auth: false });
  },

  postMessage: (roomId: number, body: string) =>
    apiRequest<{ message: string; data: ChatMessage }>(`/chat/rooms/${roomId}/messages`, { body: { body } }),
};

export const inboxApi = {
  list: () =>
    apiRequest<{ data: InboxConversation[]; meta?: { unread_count: number } }>('/inbox'),

  openWith: (userId: number) =>
    apiRequest<{ data: InboxConversation }>(`/inbox/with/${userId}`, { method: 'POST' }),

  messages: (conversationId: number, page?: number) => {
    const suffix = page ? `?page=${page}` : '';
    return apiRequest<Paginated<InboxMessage>>(`/inbox/${conversationId}/messages${suffix}`);
  },

  send: (conversationId: number, body?: string, imageUri?: string) => {
    if (imageUri) {
      const formData = new FormData();
      if (body) formData.append('body', body);
      formData.append('image', new File(imageUri));
      return apiFormRequest<{ message: string; data: InboxMessage }>(
        `/inbox/${conversationId}/messages`,
        formData,
      );
    }

    return apiRequest<{ message: string; data: InboxMessage }>(`/inbox/${conversationId}/messages`, {
      body: { body },
    });
  },
};

export function unwrapResource<T>(payload: { data: T } | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/** Cart API returns `{ data: Cart }` (GET) or `{ cart: CartResource }` (mutations). */
export function unwrapCart(
  payload: { data?: Cart } | { cart?: { data: Cart } | Cart } | Cart,
): Cart {
  if (payload && typeof payload === 'object' && 'cart' in payload && payload.cart) {
    return unwrapResource(payload.cart as { data: Cart } | Cart);
  }
  return unwrapResource(payload as { data: Cart } | Cart);
}
