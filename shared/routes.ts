import { z } from 'zod';
import { insertUserSchema, insertScheduleSchema, insertWorkLogSchema, insertAlertSchema, users, schedules, workLogs, alerts } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/users',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/users/:id',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/users',
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({ username: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.validation,
      },
    },
  },
  schedules: {
    get: {
      method: 'GET' as const,
      path: '/api/schedules/:date',
      responses: {
        200: z.custom<typeof schedules.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    upsert: {
      method: 'POST' as const,
      path: '/api/schedules',
      input: insertScheduleSchema,
      responses: {
        200: z.custom<typeof schedules.$inferSelect>(),
      },
    },
  },
  workLogs: {
    list: {
      method: 'GET' as const,
      path: '/api/work_logs',
      responses: {
        200: z.array(z.custom<typeof workLogs.$inferSelect>()),
      },
    },
    checkInOut: {
      method: 'POST' as const,
      path: '/api/work_logs/check',
      input: z.object({ dealerId: z.number(), type: z.enum(['check_in', 'check_out']) }),
      responses: {
        200: z.custom<typeof workLogs.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  alerts: {
    list: {
      method: 'GET' as const,
      path: '/api/alerts',
      responses: {
        200: z.array(z.custom<typeof alerts.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/alerts',
      input: insertAlertSchema,
      responses: {
        201: z.custom<typeof alerts.$inferSelect>(),
      },
    },
    resolve: {
      method: 'PATCH' as const,
      path: '/api/alerts/:id/resolve',
      responses: {
        200: z.custom<typeof alerts.$inferSelect>(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
