export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.').replace(/^body\./, ''),
        path: i.path.join('.'),
        message: i.message,
      }));
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = details;
      return next(err);
    }
    req.validated = result.data;
    return next();
  };
}

