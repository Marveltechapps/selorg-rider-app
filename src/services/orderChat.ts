import {request} from './api/client';

export interface OrderChatMessage {
  id: string;
  me: boolean;
  text: string;
  sender: string;
  createdAt: string;
}

interface DeliveryMessageDto {
  messageId: string;
  orderId: string;
  senderType: 'rider' | 'customer' | 'admin';
  senderId: string;
  senderName?: string;
  body: string;
  createdAt: string;
}

function toLocal(dto: DeliveryMessageDto): OrderChatMessage {
  return {
    id: dto.messageId,
    me: dto.senderType === 'rider',
    text: dto.body,
    sender: dto.senderName || (dto.senderType === 'admin' ? 'Support' : dto.senderType === 'rider' ? 'You' : 'Customer'),
    createdAt: typeof dto.createdAt === 'string' ? dto.createdAt : new Date(dto.createdAt).toISOString(),
  };
}

export async function loadOrderChat(
  orderId: string,
  _customerName?: string,
): Promise<OrderChatMessage[]> {
  const result = await request<DeliveryMessageDto[]>(
    `/picker/shared-orders/${orderId}/chat`,
  );
  if (!result.ok || !result.data) {
    return [];
  }
  return result.data.map(toLocal);
}

export async function sendOrderChat(
  orderId: string,
  text: string,
  _customerName?: string,
): Promise<{messages: OrderChatMessage[]; autoReply?: OrderChatMessage}> {
  const trimmed = text.trim();
  if (!trimmed) {
    return {messages: await loadOrderChat(orderId)};
  }
  const clientMessageId = `me-${Date.now()}`;
  const result = await request<DeliveryMessageDto>(
    `/picker/shared-orders/${orderId}/chat`,
    {
      method: 'POST',
      body: JSON.stringify({body: trimmed, clientMessageId}),
    },
  );
  const messages = await loadOrderChat(orderId);
  if (!result.ok) {
    return {messages};
  }
  return {messages};
}

export async function appendOrderChat(
  orderId: string,
  message: OrderChatMessage,
): Promise<OrderChatMessage[]> {
  const messages = await loadOrderChat(orderId);
  if (!messages.find(m => m.id === message.id)) {
    messages.push(message);
  }
  return messages;
}
