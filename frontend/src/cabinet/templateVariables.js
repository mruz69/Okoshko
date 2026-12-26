export const TEMPLATE_VARIABLES = [
  'client_name', 'business_name', 'date', 'time', 'services', 'total_price', 'delay',
];

export const TEMPLATE_VARIABLE_CHIPS = TEMPLATE_VARIABLES;

export function unknownTemplateVariables(body) {
  const unknown = [];
  String(body || '').replace(/\\{(\\w+)\\}/g, (_match, key) => {
    if (!TEMPLATE_VARIABLES.includes(key) && !unknown.includes(key)) unknown.push(key);
    return _match;
  });
  return unknown;
}