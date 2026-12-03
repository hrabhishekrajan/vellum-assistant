import { Buffer } from "node:buffer";

import { z } from "zod";

import {
  decodeBinaryWebSocketFrame,
  type AriaBinaryWebSocketFrame,
} from "./binary-websocket.js";

export const ARIA_TUNNEL_SUBPROTOCOL = "aria-tunnel-v1";

export const ARIA_FRAME_TYPES = {
  registered: "registered",
  httpRequest: "http_request",
  httpResponse: "http_response",
  websocketOpen: "websocket_open",
  websocketOpened: "websocket_opened",
  websocketOpenError: "websocket_open_error",
  websocketMessage: "websocket_message",
  websocketClose: "websocket_close",
  heartbeat: "heartbeat",
} as const;

export const ARIA_WEBSOCKET_MESSAGE_TYPES = {
  text: "text",
  binary: "binary",
} as const;

export type AriaHeaders = Record<string, string[]>;
export type AriaWebSocketMessageType =
  (typeof ARIA_WEBSOCKET_MESSAGE_TYPES)[keyof typeof ARIA_WEBSOCKET_MESSAGE_TYPES];

export type AriaRegisteredFrame = {
  type: typeof ARIA_FRAME_TYPES.registered;
  assistant_id: string;
  public_url: string;
};

export type AriaHttpRequestFrame = {
  type: typeof ARIA_FRAME_TYPES.httpRequest;
  request_id: string;
  method: string;
  path: string;
  raw_query?: string;
  headers: AriaHeaders;
  body_base64?: string;
};

export type AriaHttpResponseFrame = {
  type: typeof ARIA_FRAME_TYPES.httpResponse;
  request_id: string;
  status_code: number;
  headers?: AriaHeaders;
  body_base64?: string;
};

export type AriaWebSocketOpenFrame = {
  type: typeof ARIA_FRAME_TYPES.websocketOpen;
  connection_id: string;
  path: string;
  raw_query?: string;
  headers: AriaHeaders;
  subprotocol?: string;
  binary_messages?: boolean;
};

export type AriaWebSocketOpenedFrame = {
  type: typeof ARIA_FRAME_TYPES.websocketOpened;
  connection_id: string;
};

export type AriaWebSocketOpenErrorFrame = {
  type: typeof ARIA_FRAME_TYPES.websocketOpenError;
  connection_id: string;
  reason?: string;
};

export type AriaWebSocketMessageFrame = {
  type: typeof ARIA_FRAME_TYPES.websocketMessage;
  connection_id: string;
  message_type: AriaWebSocketMessageType;
  body_base64?: string;
};

export type AriaWebSocketCloseFrame = {
  type: typeof ARIA_FRAME_TYPES.websocketClose;
  connection_id: string;
  code?: number;
  reason?: string;
};

export type AriaHeartbeatFrame = {
  type: typeof ARIA_FRAME_TYPES.heartbeat;
};

export type AriaFrame =
  | AriaBinaryWebSocketFrame
  | AriaRegisteredFrame
  | AriaHttpRequestFrame
  | AriaHttpResponseFrame
  | AriaWebSocketOpenFrame
  | AriaWebSocketOpenedFrame
  | AriaWebSocketOpenErrorFrame
  | AriaWebSocketMessageFrame
  | AriaWebSocketCloseFrame
  | AriaHeartbeatFrame;

export type AriaWebSocketInboundFrame =
  | AriaBinaryWebSocketFrame
  | AriaWebSocketOpenFrame
  | AriaWebSocketMessageFrame
  | AriaWebSocketCloseFrame;

const headersSchema = z.record(z.string(), z.array(z.string()));

const registeredFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.registered),
  assistant_id: z.string(),
  public_url: z.string(),
});

const httpRequestFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.httpRequest),
  request_id: z.string(),
  method: z.string(),
  path: z.string(),
  raw_query: z.string().optional(),
  headers: headersSchema,
  body_base64: z.string().optional(),
});

const websocketOpenFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.websocketOpen),
  connection_id: z.string(),
  path: z.string(),
  raw_query: z.string().optional(),
  headers: headersSchema,
  subprotocol: z.string().optional(),
  binary_messages: z.boolean().optional(),
});

const websocketMessageTypeSchema = z.enum([
  ARIA_WEBSOCKET_MESSAGE_TYPES.text,
  ARIA_WEBSOCKET_MESSAGE_TYPES.binary,
]);

const websocketMessageFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.websocketMessage),
  connection_id: z.string(),
  message_type: websocketMessageTypeSchema,
  body_base64: z.string().optional(),
});

const websocketCloseFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.websocketClose),
  connection_id: z.string(),
  code: z.number().optional(),
  reason: z.string().optional(),
});

const heartbeatFrameSchema = z.object({
  type: z.literal(ARIA_FRAME_TYPES.heartbeat),
});

const inboundFrameSchema = z.discriminatedUnion("type", [
  registeredFrameSchema,
  httpRequestFrameSchema,
  websocketOpenFrameSchema,
  websocketMessageFrameSchema,
  websocketCloseFrameSchema,
  heartbeatFrameSchema,
]);

export function parseAriaFrame(data: unknown): AriaFrame | undefined {
  const bytes =
    data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : ArrayBuffer.isView(data)
        ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
        : undefined;
  if (bytes?.[0] === 1) {
    return decodeBinaryWebSocketFrame(bytes);
  }
  const raw = decodeWebSocketData(data);
  if (raw === undefined) return undefined;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }

  const result = inboundFrameSchema.safeParse(parsed);
  return result.success ? result.data : undefined;
}

function decodeWebSocketData(data: unknown): string | undefined {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString("utf8");
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString(
      "utf8",
    );
  }
  return undefined;
}
