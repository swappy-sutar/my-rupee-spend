import { ValidationError } from '../utils/AppError.js';

export function validate(schemas = {}) {
  return (req, res, next) => {
    const details = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            location: part,
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (details.length > 0) {
      return next(new ValidationError('Request validation failed', details));
    }

    return next();
  };
}
