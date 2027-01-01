export const categoryMeta: Record<string, { icon: string; color: string }> = {
  Groceries: { icon: '🥑', color: '#426c59' }, Dining: { icon: '☕', color: '#d59b60' }, 'Dining out': { icon: '🍽️', color: '#d59b60' }, Transport: { icon: '🚇', color: '#7487a2' }, Shopping: { icon: '✳️', color: '#c98277' }, Bills: { icon: '⚡', color: '#8295a1' }, Subscriptions: { icon: '♫', color: '#9c84b2' }, Income: { icon: '↗', color: '#3e8068' }, Other: { icon: '◇', color: '#a5ada6' }
};
export const categories = ['Groceries', 'Dining', 'Transport', 'Shopping', 'Bills', 'Subscriptions', 'Income', 'Other'];
export function categoryIcon(name: string) { return categoryMeta[name]?.icon ?? '◇'; }
export function categoryColor(name: string) { return categoryMeta[name]?.color ?? '#9ba69e'; }
