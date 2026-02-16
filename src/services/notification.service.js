const { sendEmail } = require('../emails/sender');
const logger = require('../utils/logger');

async function notifyComplaintReceived({ complaint, partner, agent }) {
  await Promise.all([
    sendEmail({
      to: partner.email,
      subject: `Complaint #${complaint.id} Received`,
      template: 'complaintReceived',
      data: {
        partnerName: partner.name,
        complaintId: complaint.id,
        title: complaint.title,
        agentName: agent.name,
      },
      complaintId: complaint.id,
    }),
    sendEmail({
      to: agent.email,
      subject: `New Complaint #${complaint.id} Assigned to You`,
      template: 'assignedHandler',
      data: {
        handlerName: agent.name,
        complaintId: complaint.id,
        title: complaint.title,
        partnerName: partner.name,
        tier: 'Tier 1',
        slaDeadline: new Date(complaint.sla_deadline_at).toLocaleString(),
      },
      complaintId: complaint.id,
    }),
  ]);
}

async function notifyEscalation({ complaint, partner, manager, reason }) {
  await Promise.all([
    sendEmail({
      to: partner.email,
      subject: `Complaint #${complaint.id} Escalated`,
      template: 'escalatedToManager',
      data: {
        partnerName: partner.name,
        complaintId: complaint.id,
        title: complaint.title,
        reason: reason === 'sla_breach' ? 'SLA deadline exceeded' : 'Agent escalation',
        managerName: manager.name,
      },
      complaintId: complaint.id,
    }),
    sendEmail({
      to: manager.email,
      subject: `Escalated Complaint #${complaint.id} Assigned to You`,
      template: 'assignedHandler',
      data: {
        handlerName: manager.name,
        complaintId: complaint.id,
        title: complaint.title,
        partnerName: partner.name,
        tier: 'Tier 2',
        slaDeadline: new Date(complaint.sla_deadline_at).toLocaleString(),
      },
      complaintId: complaint.id,
    }),
  ]);
}

async function notifyResolved({ complaint, partner, resolver }) {
  await sendEmail({
    to: partner.email,
    subject: `Complaint #${complaint.id} Resolved`,
    template: 'complaintResolved',
    data: {
      partnerName: partner.name,
      complaintId: complaint.id,
      title: complaint.title,
      resolverName: resolver.name,
    },
    complaintId: complaint.id,
  });
}

module.exports = { notifyComplaintReceived, notifyEscalation, notifyResolved };
