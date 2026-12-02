(function (root, factory) {
  const domain = factory();
  if (typeof module === 'object' && module.exports) module.exports = domain;
  if (root) root.GymDomain = domain;
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';

  function parseDate(value) {
    const parts = String(value || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) return null;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return date.toISOString().slice(0, 10) === value ? date : null;
  }

  function addDays(value, days) {
    const date = parseDate(value);
    const offset = Number(days);
    if (!date || !Number.isInteger(offset) || offset < 1 || offset > 3650) {
      throw new Error('La fecha o duración del plan no es válida.');
    }
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function daysBetween(from, to) {
    const start = parseDate(from);
    const end = parseDate(to);
    if (!start || !end) return null;
    return Math.floor((end.getTime() - start.getTime()) / 86400000);
  }

  function membershipStatus(membership, today) {
    if (membership.status === 'Inactiva' || membership.status === 'Anulada') return membership.status;
    if (Number(membership.paid) < Number(membership.amount)) return 'Pago pendiente';
    const remaining = daysBetween(today, membership.end);
    if (remaining === null || remaining < 0) return 'Vencida';
    return remaining <= 7 ? 'Por vencer' : 'Activa';
  }

  function canEnter(memberships, clientId, date) {
    return memberships.some((membership) => {
      if (membership.clientId !== clientId) return false;
      if (Number(membership.paid) < Number(membership.amount)) return false;
      if (membership.status === 'Inactiva' || membership.status === 'Anulada') return false;
      return membership.start <= date && membership.end >= date;
    });
  }

  function canClientEnter(client, memberships, date) {
    return client?.status === 'Activo' && canEnter(memberships, client.id, date);
  }

  function stockOnHand(product, movements) {
    return movements.reduce((stock, movement) => {
      if (movement.productId !== product.id) return stock;
      const quantity = Number(movement.quantity) || 0;
      if (movement.type === 'Entrada') return stock + quantity;
      if (movement.type === 'Salida') return stock - quantity;
      if (movement.type === 'Ajuste') return stock + quantity;
      return stock;
    }, Number(product.initialStock) || 0);
  }

  function outstandingBalance(membership) {
    return Math.max(0, Number(membership.amount) - Number(membership.paid));
  }

  return { addDays, canClientEnter, canEnter, daysBetween, membershipStatus, outstandingBalance, parseDate, stockOnHand };
}));
