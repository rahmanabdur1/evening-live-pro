import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Evening Live Pro API',
      version: '1.0.0',
      description: `
# Evening Live Pro Backend API

Real-time live streaming platform with gift economy, wallet system, and WebSocket-powered chat.

## Authentication
All protected endpoints require a Bearer token in the Authorization header:
\`Authorization: Bearer <accessToken>\`

## WebSocket Events

Connect to \`ws://host/\` with:
\`\`\`json
{ "auth": { "token": "<accessToken>" } }
\`\`\`

### Emit Events
- \`join_room\` — \`{ streamId }\`
- \`leave_room\` — no payload
- \`send_message\` — \`{ message }\`
- \`reaction\` — \`{ emoji }\`
- \`gift_send\` — \`{ giftId, receiverId, quantity }\`

### Listen Events
- \`joined_room\` \`user_joined\` \`user_left\`
- \`chat_message\` \`gift_received\` \`reaction\`
- \`stream_status\` \`wallet_update\`
      `,
      contact: { name: 'Evening Live Pro Team' },
    },
    servers: [
      { url: '/api/v1', description: 'API v1' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ BearerAuth: [] }],
  },
  apis: ['./src/modules/**/*.routes.ts'],
});
