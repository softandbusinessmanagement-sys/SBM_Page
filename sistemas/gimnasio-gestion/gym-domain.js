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

  const CLOSED_STATUSES = ['Inactiva', 'Anulada', 'Finalizada'];

  function membershipClosed(membership) {
    return CLOSED_STATUSES.includes(membership.status);
  }

  function membershipBlocked(membership) {
    return membershipClosed(membership) || membership.status === 'Suspendida';
  }

  function membershipStatus(membership, today) {
    if (membershipBlocked(membership)) return membership.status;
    if (Number(membership.paid) < Number(membership.amount)) return 'Pago pendiente';
    const remaining = daysBetween(today, membership.end);
    if (remaining === null || remaining < 0) return 'Vencida';
    return remaining <= 7 ? 'Por vencer' : 'Activa';
  }

  function membershipRemainingDays(membership, today) {
    if (membershipClosed(membership)) return 0;
    const remaining = daysBetween(today, membership.end);
    return remaining === null ? 0 : Math.max(0, remaining);
  }

  /* Valor no consumido de una membresía, para cambiarla de plan o compensarla. */
  function membershipCredit(membership, today) {
    const totalDays = daysBetween(membership.start, membership.end);
    const paid = Math.max(0, Number(membership.paid) || 0);
    if (!totalDays || totalDays <= 0 || !paid) return 0;
    const remaining = membershipRemainingDays(membership, today);
    const credit = Math.min(paid, (paid * remaining) / totalDays);
    return Math.round(credit * 100) / 100;
  }

  function canEnter(memberships, clientId, date) {
    return memberships.some((membership) => {
      if (membership.clientId !== clientId) return false;
      if (Number(membership.paid) < Number(membership.amount)) return false;
      if (membershipBlocked(membership)) return false;
      if (String(membership.restrictions || '').trim()) return false;
      return membership.start <= date && membership.end >= date;
    });
  }

  function activeMembershipFor(memberships, clientId, date) {
    return memberships.find((membership) => (
      membership.clientId === clientId
      && Number(membership.paid) >= Number(membership.amount)
      && !membershipBlocked(membership)
      && membership.start <= date && membership.end >= date
    ));
  }

  function attendanceAccess({ client, memberships, attendances, date }) {
    if (!client) return { allowed: false, reason: 'Cliente no reconocido.', membershipId: '' };
    if (client.status !== 'Activo') {
      return { allowed: false, reason: 'Cliente inactivo.', membershipId: '' };
    }
    const membership = activeMembershipFor(memberships, client.id, date);
    if (!membership) {
      const covering = memberships.find((item) => item.clientId === client.id && item.start <= date && item.end >= date);
      const reason = covering
        ? (Number(covering.paid) < Number(covering.amount)
          ? 'Saldo pendiente de la membresía.'
          : `Membresía ${covering.status.toLocaleLowerCase()}.`)
        : 'Sin membresía pagada y vigente.';
      return { allowed: false, reason, membershipId: '' };
    }
    if (String(membership.restrictions || '').trim()) {
      return {
        allowed: false,
        reason: `Restricción de acceso: ${membership.restrictions}`,
        membershipId: membership.id,
      };
    }
    const duplicate = (attendances || []).some((entry) => (
      entry.clientId === client.id && entry.date === date && entry.result === 'Permitido'
    ));
    if (duplicate) {
      return { allowed: false, reason: 'Ingreso duplicado: el cliente ya registró su ingreso hoy.', membershipId: membership.id };
    }
    return { allowed: true, reason: `Membresía ${membership.id}`, membershipId: membership.id };
  }

  function peakHours(attendances) {
    const counts = new Map();
    (attendances || []).forEach((entry) => {
      if (entry.result !== 'Permitido') return;
      const hour = Number(String(entry.time || '').slice(0, 2));
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) return;
      counts.set(hour, (counts.get(hour) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([hour, count]) => ({ hour, label: `${String(hour).padStart(2, '0')}:00`, count }))
      .sort((a, b) => b.count - a.count || a.hour - b.hour);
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

  return {
    activeMembershipFor, addDays, attendanceAccess, canClientEnter, canEnter, daysBetween,
    membershipBlocked, membershipClosed, membershipCredit, membershipRemainingDays,
    membershipStatus, outstandingBalance, parseDate, peakHours, stockOnHand,
  };
}));
