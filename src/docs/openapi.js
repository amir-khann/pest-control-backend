export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Halasco API',
    version: '1.0.0',
    description: 'REST API for pest control operations (auth, clients, sites, buildings, traps, inspections, tasks, floor plans, users, reports).',
  },
  servers: [
    {
      url: 'http://localhost:5050',
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Dashboard' },
    { name: 'Clients' },
    { name: 'Sites' },
    { name: 'Buildings' },
    { name: 'Floors' },
    { name: 'Traps' },
    { name: 'Inspections' },
    { name: 'Tasks' },
    { name: 'Floor Plans' },
    { name: 'Users' },
    { name: 'Reports' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          user: {
            type: 'object',
            additionalProperties: true,
          },
        },
      },
      GenericObject: {
        type: 'object',
        additionalProperties: true,
      },
      GenericArray: {
        type: 'array',
        items: {
          $ref: '#/components/schemas/GenericObject',
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          200: {
            description: 'API is healthy',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericObject' },
              },
            },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and get JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginResponse' },
              },
            },
          },
          401: { description: 'Invalid credentials' },
          403: { description: 'Inactive account' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Current user',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericObject' },
              },
            },
          },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/dashboard': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get dashboard metrics',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Dashboard metrics',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericObject' },
              },
            },
          },
        },
      },
    },
    '/api/clients': {
      get: {
        tags: ['Clients'],
        summary: 'List clients',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Client list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Clients'],
        summary: 'Create a client',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Client created' },
        },
      },
    },
    '/api/clients/{id}': {
      patch: {
        tags: ['Clients'],
        summary: 'Update a client',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Client updated' },
          404: { description: 'Client not found' },
        },
      },
    },
    '/api/sites': {
      get: {
        tags: ['Sites'],
        summary: 'List sites',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Site list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Sites'],
        summary: 'Create a site',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Site created' },
        },
      },
    },
    '/api/sites/{id}': {
      patch: {
        tags: ['Sites'],
        summary: 'Update a site',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Site updated' },
          404: { description: 'Site not found' },
        },
      },
    },
    '/api/buildings': {
      get: {
        tags: ['Buildings'],
        summary: 'List buildings',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Building list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Buildings'],
        summary: 'Create a building',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Building created' },
        },
      },
    },
    '/api/buildings/{id}': {
      patch: {
        tags: ['Buildings'],
        summary: 'Update a building',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Building updated' },
          404: { description: 'Building not found' },
        },
      },
    },
    '/api/floors': {
      get: {
        tags: ['Floors'],
        summary: 'List floors (optional buildingId filter)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'buildingId', in: 'query', schema: { type: 'string' } }],
        responses: {
          200: {
            description: 'Floor list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
    },
    '/api/traps': {
      get: {
        tags: ['Traps'],
        summary: 'List traps (supports filters)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'buildingId', in: 'query', schema: { type: 'string' } },
          { name: 'floorId', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Trap list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Traps'],
        summary: 'Create a trap',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Trap created' },
        },
      },
    },
    '/api/traps/{id}': {
      get: {
        tags: ['Traps'],
        summary: 'Get trap details and inspection history',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Trap details' },
          404: { description: 'Trap not found' },
        },
      },
      patch: {
        tags: ['Traps'],
        summary: 'Update a trap',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Trap updated' },
          404: { description: 'Trap not found' },
        },
      },
      delete: {
        tags: ['Traps'],
        summary: 'Delete a trap',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Trap deleted' },
          404: { description: 'Trap not found' },
        },
      },
    },
    '/api/traps/{id}/qr': {
      post: {
        tags: ['Traps'],
        summary: 'Generate trap QR code',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'QR generated' },
          404: { description: 'Trap not found' },
        },
      },
    },
    '/api/inspections': {
      get: {
        tags: ['Inspections'],
        summary: 'List inspections (supports filters)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'buildingId', in: 'query', schema: { type: 'string' } },
          { name: 'rbsId', in: 'query', schema: { type: 'string' } },
          { name: 'technicianId', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Inspection list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Inspections'],
        summary: 'Create an inspection',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Inspection created' },
        },
      },
    },
    '/api/inspections/{id}': {
      patch: {
        tags: ['Inspections'],
        summary: 'Update an inspection',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Inspection updated' },
          404: { description: 'Inspection not found' },
        },
      },
    },
    '/api/inspections/floor': {
      post: {
        tags: ['Inspections'],
        summary: 'Submit inspection results for every device on a floor atomically',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['buildingId', 'floorId', 'inspectionDate', 'inspections'],
                properties: {
                  buildingId: { type: 'string' },
                  floorId: { type: 'string' },
                  inspectionDate: { type: 'string', format: 'date' },
                  inspectionTime: { type: 'string' },
                  poisonType: { type: 'string' },
                  poisonBrand: { type: 'string' },
                  nextInspectionDate: { type: 'string', format: 'date' },
                  status: { type: 'string', enum: ['Draft', 'Submitted'] },
                  inspections: { type: 'array', items: { $ref: '#/components/schemas/GenericObject' } },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Inspection records created for all floor devices' },
          400: { description: 'Floor inspection is incomplete or invalid' },
        },
      },
    },
    '/api/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Task list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create a task',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'Task created' },
        },
      },
    },
    '/api/tasks/{id}': {
      patch: {
        tags: ['Tasks'],
        summary: 'Update a task',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Task updated' },
          404: { description: 'Task not found' },
        },
      },
    },
    '/api/floor-plans': {
      get: {
        tags: ['Floor Plans'],
        summary: 'List floor plans (supports floorId/buildingId filters)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'floorId', in: 'query', schema: { type: 'string' } },
          { name: 'buildingId', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Floor plan list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
    },
    '/api/floor-plans/{floorId}': {
      put: {
        tags: ['Floor Plans'],
        summary: 'Create or update a floor plan',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'floorId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          200: { description: 'Floor plan saved' },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List users',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'User list',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericArray' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Users'],
        summary: 'Create a user',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenericObject' },
            },
          },
        },
        responses: {
          201: { description: 'User created' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/api/reports/summary': {
      get: {
        tags: ['Reports'],
        summary: 'Get summary report payload',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Summary report',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GenericObject' },
              },
            },
          },
        },
      },
    },
  },
}
