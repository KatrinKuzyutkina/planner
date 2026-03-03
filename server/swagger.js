const swaggerUi = require('swagger-ui-express');

function buildSpec(serverUrl) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Task Manager API',
      version: '1.0.0',
      description: 'API for tasks, notes, projects, finances and AI assistant.'
    },
    servers: [{ url: serverUrl }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 12 },
            username: { type: 'string', example: 'katarina' },
            role: { type: 'string', enum: ['user', 'admin'], example: 'user' }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            user: { $ref: '#/components/schemas/User' },
            token: { type: 'string', example: 'jwt-token' },
            expiresAt: { type: 'string', format: 'date-time', example: '2026-03-10T15:22:01.000Z' },
            expiresIn: { type: 'string', example: '7d' }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            message: { type: 'string' }
          }
        }
      }
    },
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Health check',
          responses: {
            200: {
              description: 'Server is healthy',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { status: { type: 'string', example: 'ok' } }
                  }
                }
              }
            }
          }
        }
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register user',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'password'],
                  properties: {
                    username: { type: 'string', example: 'katarina' },
                    password: { type: 'string', example: 'strong-password-123' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Registered',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
                }
              }
            },
            400: {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Username and password are required' }
                }
              }
            },
            409: {
              description: 'Username already exists',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'User with this username already exists' }
                }
              }
            },
            500: {
              description: 'Server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Server error' }
                }
              }
            }
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login user',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'password'],
                  properties: {
                    username: { type: 'string', example: 'katarina' },
                    password: { type: 'string', example: 'strong-password-123' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Logged in',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
                }
              }
            },
            401: {
              description: 'Invalid credentials',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Invalid credentials' }
                }
              }
            }
          }
        }
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current user',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Current user',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        },
        put: {
          tags: ['Auth'],
          summary: 'Update current user profile',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    username: { type: 'string', example: 'katarina_new' },
                    password: { type: 'string', example: 'new-strong-password-123' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Profile updated' },
            400: { description: 'Validation error' },
            401: { description: 'Unauthorized' },
            409: { description: 'Username already taken' }
          }
        }
      },
      '/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'Get all users (admin only)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Users list',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      users: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/User' }
                      }
                    }
                  }
                }
              }
            },
            401: { description: 'Unauthorized' },
            403: {
              description: 'Forbidden',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Forbidden: insufficient role' }
                }
              }
            }
          }
        }
      },
      '/admin/users/{id}/role': {
        patch: {
          tags: ['Admin'],
          summary: 'Update user role (admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: 'path',
              name: 'id',
              required: true,
              schema: { type: 'integer' }
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['role'],
                  properties: {
                    role: { type: 'string', enum: ['user', 'admin'], example: 'admin' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Role updated' },
            400: { description: 'Invalid request' },
            401: { description: 'Unauthorized' },
            403: {
              description: 'Forbidden',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Forbidden: insufficient role' }
                }
              }
            },
            404: { description: 'User not found' }
          }
        }
      },
      '/tasks': {
        get: {
          tags: ['Tasks'],
          summary: 'Get tasks',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of tasks' },
            401: { description: 'Unauthorized' }
          }
        },
        post: {
          tags: ['Tasks'],
          summary: 'Create task',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['title', 'dueDate'],
                  properties: {
                    title: { type: 'string', example: 'Подготовить отчёт' },
                    dueDate: { type: 'string', example: '2026-03-03' },
                    startTime: { type: 'string', example: '10:00' },
                    endTime: { type: 'string', example: '11:00' },
                    category: { type: 'string', example: 'Работа' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Task created' },
            400: { description: 'Validation error' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        }
      },
      '/tasks/{id}': {
        put: {
          tags: ['Tasks'],
          summary: 'Update task',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Обновленный заголовок задачи' },
                    dueDate: { type: 'string', example: '2026-03-05' },
                    startTime: { type: 'string', example: '11:00' },
                    endTime: { type: 'string', example: '12:00' },
                    category: { type: 'string', example: 'Работа' },
                    completed: { type: 'boolean', example: false }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Task updated' },
            400: { description: 'Validation error' },
            401: { description: 'Unauthorized' },
            404: { description: 'Task not found' }
          }
        },
        delete: {
          tags: ['Tasks'],
          summary: 'Delete task',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          responses: {
            200: { description: 'Task deleted' },
            401: { description: 'Unauthorized' },
            404: { description: 'Task not found' }
          }
        }
      },
      '/notes': {
        get: {
          tags: ['Notes'],
          summary: 'Get notes',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of notes' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        },
        post: {
          tags: ['Notes'],
          summary: 'Create note',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Планирование' },
                    text: { type: 'string', example: 'Текст заметки' },
                    category: { type: 'string', example: 'Личное' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Note created' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        }
      },
      '/notes/{id}': {
        put: {
          tags: ['Notes'],
          summary: 'Update note',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Обновленная заметка' },
                    text: { type: 'string', example: 'Новый текст заметки' },
                    category: { type: 'string', example: 'Личное' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Note updated' },
            401: { description: 'Unauthorized' },
            404: { description: 'Note not found' }
          }
        },
        delete: {
          tags: ['Notes'],
          summary: 'Delete note',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          responses: {
            200: { description: 'Note deleted' },
            401: { description: 'Unauthorized' },
            404: { description: 'Note not found' }
          }
        }
      },
      '/projects': {
        get: {
          tags: ['Projects'],
          summary: 'Get projects',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of projects' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        },
        post: {
          tags: ['Projects'],
          summary: 'Create project',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    name: { type: 'string', example: 'Курсовая работа' },
                    description: { type: 'string', example: 'Описание проекта' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Project created' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        }
      },
      '/projects/{id}': {
        put: {
          tags: ['Projects'],
          summary: 'Update project',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Обновленное имя проекта' },
                    description: { type: 'string', example: 'Обновленное описание проекта' },
                    status: { type: 'string', example: 'active' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Project updated' },
            401: { description: 'Unauthorized' },
            404: { description: 'Project not found' }
          }
        },
        delete: {
          tags: ['Projects'],
          summary: 'Delete project',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          responses: {
            200: { description: 'Project deleted' },
            401: { description: 'Unauthorized' },
            404: { description: 'Project not found' }
          }
        }
      },
      '/finance/operations': {
        get: {
          tags: ['Finance'],
          summary: 'Get finance operations',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of operations' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        },
        post: {
          tags: ['Finance'],
          summary: 'Create finance operation',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['amount', 'type', 'date'],
                  properties: {
                    amount: { type: 'number', example: 12000 },
                    type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
                    date: { type: 'string', example: '2026-03-03' },
                    comment: { type: 'string', example: 'Покупка продуктов' },
                    category: { type: 'string', example: 'Продукты' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Operation created' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            }
          }
        }
      },
      '/finance/operations/{id}': {
        put: {
          tags: ['Finance'],
          summary: 'Update finance operation',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['amount', 'type', 'date'],
                  properties: {
                    amount: { type: 'number', example: 1000 },
                    type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
                    date: { type: 'string', example: '2026-03-04' },
                    comment: { type: 'string', example: 'Обновленный комментарий' },
                    category: { type: 'string', example: 'Другое' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Operation updated' },
            401: { description: 'Unauthorized' },
            404: { description: 'Operation not found' }
          }
        },
        delete: {
          tags: ['Finance'],
          summary: 'Delete finance operation',
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'integer' } }
          ],
          responses: {
            200: { description: 'Operation deleted' },
            401: { description: 'Unauthorized' },
            404: { description: 'Operation not found' }
          }
        }
      },
      '/ai/assistant': {
        post: {
          tags: ['AI'],
          summary: 'Send message to AI assistant',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['message'],
                  properties: {
                    message: { type: 'string', example: 'Помоги распланировать неделю' },
                    history: { type: 'array', items: { type: 'object' } },
                    context: { type: 'object' },
                    projectId: { type: 'integer', nullable: true },
                    sessionId: { type: 'integer', nullable: true }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'AI response' },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                  example: { message: 'Token not provided' }
                }
              }
            },
            502: { description: 'Provider error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
          }
        }
      }
    }
  };
}

function setupSwagger(app, port) {
  const serverUrl = process.env.SWAGGER_SERVER_URL || `http://localhost:${port}`;
  const spec = buildSpec(serverUrl);
  app.get('/api-docs.json', (_req, res) => {
    res.json(spec);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec, { explorer: true, swaggerOptions: { persistAuthorization: true } }));
}

module.exports = { setupSwagger };
