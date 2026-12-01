import { apiFetch, API_BASE, getToken } from "./client";

/**
 * Staff Review, Verification & Dispatch Routing
 */

/**
 * Download an applicant's biodata as a PDF (`GET
 * /staff/applications/{id}/biodata-pdf`) and save it to the browser. Can't
 * use `apiFetch` here — it always parses the response as JSON/text — so this
 * does its own authenticated fetch and reads the response as a blob.
 */
export async function downloadStaffBiodataPdf(applicationId) {
  const token = getToken();
  const response = await fetch(`${API_BASE}/staff/applications/${applicationId}/biodata-pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let errorMsg = `Could not generate the biodata PDF (error ${response.status}).`;
    try {
      const errData = await response.json();
      if (errData?.detail) errorMsg = errData.detail;
    } catch (_) {
      try {
        const text = await response.text();
        if (text) errorMsg = text;
      } catch (_) {}
    }
    throw new Error(errorMsg);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `biodata_${applicationId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Paginated, filterable queue across all application types (`GET /staff/queue`).
 */
export async function getStaffQueue({ status, application_type, payment_status, state, lga, staff_id, page = 1, page_size = 20, sort, is_urgent_only, waiting_for_agent, show_all, search } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (application_type) params.set("application_type", application_type);
  if (payment_status) params.set("payment_status", payment_status);
  if (state) params.set("state", state);
  if (lga) params.set("lga", lga);
  if (staff_id !== undefined && staff_id !== null) params.set("staff_id", staff_id);
  if (sort) params.set("sort", sort);
  if (is_urgent_only) params.set("is_urgent_only", "true");
  if (waiting_for_agent) params.set("waiting_for_agent", "true");
  if (show_all) params.set("show_all", "true");
  if (search) params.set("search", search);
  params.set("page", page);
  params.set("page_size", page_size);
  return apiFetch(`/staff/queue?${params.toString()}`, {
    method: "GET",
  });
}

/**
 * Retrieve single application details for staff review (`GET /staff/applications/{id}`).
 */
export async function getStaffApplication(applicationId) {
  const cleanId = String(applicationId).replace(/^app_/, "");
  const res = await apiFetch(`/staff/applications/${cleanId}`, {
    method: "GET",
  });
  // A 403 means another staff member has claimed this application — show
  // that, rather than retrying a route that would just refuse it too.
  if (!res.error || res.status === 403 || res.status === 401) return res;
  return apiFetch(`/applications/${cleanId}`, {
    method: "GET",
  });
}

/**
 * Claim an unclaimed application for the current staff member. Once claimed,
 * the application is marked with their staff ID and no other staff member
 * can see or act on it. 403s if it's already claimed by someone else.
 * (`POST /staff/applications/{id}/claim`)
 */
export async function staffClaimApplication(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/claim`, {
    method: "POST",
  });
}

/**
 * Move `fresh` application from `submitted`/`staff_review` to `staff_review` with verification notes.
 * (`POST /staff/applications/{id}/approve`)
 */
export async function staffApproveApplication(applicationId, { note }) {
  return apiFetch(`/staff/applications/${applicationId}/approve`, {
    method: "POST",
    body: { note },
  });
}

/**
 * Reject application (`-> staff_rejected`) requiring customer correction.
 * (`POST /staff/applications/{id}/reject`)
 */
export async function staffRejectApplication(applicationId, { reason }) {
  return apiFetch(`/staff/applications/${applicationId}/reject`, {
    method: "POST",
    body: { reason },
  });
}

/**
 * Enroll `fresh` application in mandatory driving school (`-> driving_school_enrolled`).
 * The server computes `driving_school_target_date` itself (holiday-aware 26-business-day
 * countdown) — there is no way to pass a target date or driving school name to the backend,
 * only the verification image/screenshot of enrollment.
 * (`POST /staff/applications/{id}/enroll-driving-school`)
 */
export async function staffEnrollDrivingSchool(applicationId, { verification_image_url, screenshot_url, file_url }) {
  const imgUrl = verification_image_url || screenshot_url || file_url || "";
  return apiFetch(`/staff/applications/${applicationId}/enroll-driving-school`, {
    method: "POST",
    body: {
      screenshot_url: imgUrl,
    },
  });
}

/**
 * Replace the verification slip attached at enrollment (wrong file uploaded).
 * Enrollment date and countdown are unchanged.
 * (`POST /staff/applications/{id}/replace-driving-school-slip`)
 */
export async function staffReplaceDrivingSchoolSlip(applicationId, { file_url }) {
  return apiFetch(`/staff/applications/${applicationId}/replace-driving-school-slip`, {
    method: "POST",
    body: { file_url, screenshot_url: file_url },
  });
}

/**
 * Upload graduation certificate (`-> driving_school_graduated`) making the application eligible for agent dispatch.
 * (`POST /staff/applications/{id}/upload-driving-school-certificate`)
 */
export async function staffUploadDrivingSchoolCertificate(applicationId, { certificate_url, screenshot_url, file_url }) {
  const certUrl = certificate_url || screenshot_url || file_url || "";
  return apiFetch(`/staff/applications/${applicationId}/upload-driving-school-certificate`, {
    method: "POST",
    body: {
      certificate_url: certUrl,
      file_url: certUrl,
      screenshot_url: certUrl,
    },
  });
}

/**
 * Confirm a driving school certificate the customer already uploaded at
 * submission (`staff_review -> driving_school_certificate_ready -> routed`),
 * skipping enrollment and the countdown entirely. 400s if no certificate
 * document exists on the application.
 * (`POST /staff/applications/{id}/confirm-driving-school-certificate`)
 */
export async function staffConfirmDrivingSchoolCertificate(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/confirm-driving-school-certificate`, {
    method: "POST",
  });
}

/**
 * Called when the 26-day countdown expires on the frontend. Transitions the
 * application from 'driving_school_enrolled' to 'driving_school_graduation' so
 * it remains visible to staff in the driving school queue while they await the
 * physical certificate to arrive.
 * (`POST /staff/applications/{id}/driving-school-countdown-expired`)
 */
export async function staffMarkDrivingSchoolCountdownExpired(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/driving-school-countdown-expired`, {
    method: "POST",
  });
}

/**
 * Route `driving_school_certificate_ready` application (`-> routed`). Creates `DLRoutingOffer` rows for active agents in the exact same LGA.
 * (`POST /staff/applications/{id}/route`)
 */
export async function staffRouteApplication(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/route`, {
    method: "POST",
  });
}

/**
 * Agents staff can manually assign this application to — active, eligible
 * for its type, and location-matched. (`GET /staff/applications/{id}/eligible-agents`)
 */
export async function staffGetEligibleAgents(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/eligible-agents`, {
    method: "GET",
  });
}

/**
 * Manually assign an agent to an application stuck at 'routed' with no
 * assignee. (`POST /staff/applications/{id}/assign-agent`)
 */
export async function staffAssignAgent(applicationId, agentId) {
  return apiFetch(`/staff/applications/${applicationId}/assign-agent`, {
    method: "POST",
    body: { agent_id: agentId },
  });
}

/**
 * Record a decision on a single uploaded document, independent of application status.
 * (`POST /staff/documents/{doc_id}/review`)
 */
export async function staffReviewDocument(documentId, { decision, note }) {
  return apiFetch(`/staff/documents/${documentId}/review`, {
    method: "POST",
    body: { decision, note },
  });
}

/**
 * Final review of a completed job (`agent_completed -> staff_final_review -> awaiting_customer`).
 * (`POST /staff/applications/{id}/final-review`)
 */
export async function staffFinalReview(applicationId, { note, decision } = {}) {
  return apiFetch(`/staff/applications/${applicationId}/final-review`, {
    method: "POST",
    body: { note, decision },
  });
}

/**
 * Approve/reject the temporary licence the agent submitted
 * (`temp_licence_pending_review -> temp_licence_issued`, or reject back to `captured`).
 * Approval is what makes the temp licence visible to the customer.
 * (`POST /staff/applications/{id}/review-temporary-licence`)
 */
export async function staffReviewTemporaryLicence(applicationId, { decision, note }) {
  return apiFetch(`/staff/applications/${applicationId}/review-temporary-licence`, {
    method: "POST",
    body: { decision, note },
  });
}

/**
 * Record dispatch details and ensure the application is in `awaiting_customer`.
 * (`POST /staff/applications/{id}/push-to-customer`)
 */
export async function staffPushToCustomer(applicationId, { dispatched_by, tracking_note } = {}) {
  return apiFetch(`/staff/applications/${applicationId}/push-to-customer`, {
    method: "POST",
    body: { dispatched_by, tracking_note },
  });
}

/**
 * Mark the physical licence card ready for pickup and notify the customer
 * (SMS+WhatsApp) — moved here from the agent portal; only staff can trigger
 * this now. Pickup venue/contact still references the assigned agent's VIO
 * office since that's where the card physically is.
 * (`POST /staff/applications/{id}/ready-for-pickup`)
 */
export async function staffReadyForPickup(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/ready-for-pickup`, {
    method: "POST",
  });
}

/**
 * Confirm physical receipt of the finished licence document
 * (`awaiting_customer -> completed`) — moved here from the customer portal;
 * only staff/admin can trigger this now. Notifies the customer that their
 * application is complete once confirmed.
 * (`POST /applications/{id}/confirm-receipt`)
 */
export async function staffConfirmReceipt(applicationId) {
  return apiFetch(`/applications/${applicationId}/confirm-receipt`, {
    method: "POST",
  });
}

/**
 * vehicle_particulars-only hard front-gate release action — replaces
 * staffRouteApplication for this type (that generic /route endpoint 400s
 * for vehicle_particulars). Requires status === "staff_review" exactly and
 * 80% of the fee paid; creates a ParticularsItemOffer per eligible item x agent.
 * (`POST /staff/applications/{id}/release-to-agents`)
 */
export async function staffReleaseParticularsToAgents(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/release-to-agents`, {
    method: "POST",
  });
}

/**
 * Per-item equivalent of staffFinalReview — approves/rejects ONE document
 * within a vehicle_particulars bundle without touching sibling items.
 * itemId accepts either a bare number or "item_123". Requires the item to
 * be at status "agent_completed".
 * (`POST /staff/particulars-items/{itemId}/final-review`)
 */
export async function staffParticularsItemFinalReview(itemId, { note, decision } = {}) {
  return apiFetch(`/staff/particulars-items/${itemId}/final-review`, {
    method: "POST",
    body: { note, decision },
  });
}

/**
 * Staff confirming (or picking a different) visit date/time for a Physical
 * Condition Inspection booking. Legal from staff_review (first schedule —
 * mints the field mechanic's link), visit_scheduled (reschedule), or
 * awaiting_mechanic_verdict (reopen — clears the completeness gate and
 * re-enables the same link). regenerate_link forces a fresh link token even
 * if one already exists (e.g. it leaked or the mechanic lost it). Response
 * includes the mechanic_link_path — staff share it over WhatsApp themselves,
 * there is no in-app "send" mechanism.
 * (`POST /staff/applications/{id}/physical-condition-inspection/schedule`)
 */
export async function schedulePciVisit(applicationId, { confirmed_date, confirmed_time, regenerate_link, note } = {}) {
  return apiFetch(`/staff/applications/${applicationId}/physical-condition-inspection/schedule`, {
    method: "POST",
    body: { confirmed_date, confirmed_time, regenerate_link, note },
  });
}

/**
 * Staff's explicit gate confirming every checklist item the field mechanic
 * captured is properly recorded — 400s listing exactly which section.item is
 * still missing a rating or required evidence. Success closes the mechanic's
 * link (410s any further writes to it) and queues the booking for the
 * senior reviewing mechanic's WhatsApp-relayed verdict. Legal only from
 * visit_scheduled.
 * (`POST /staff/applications/{id}/physical-condition-inspection/confirm-completeness`)
 */
export async function confirmPciCompleteness(applicationId) {
  return apiFetch(`/staff/applications/${applicationId}/physical-condition-inspection/confirm-completeness`, {
    method: "POST",
  });
}

/**
 * Staff's final call — informed by the senior reviewing mechanic's
 * WhatsApp-relayed verdict, never captured directly (that mechanic has zero
 * platform presence). THIS is the release action: mints the public
 * verification token and makes the branded PDF / customer report available.
 * report_images is a small freeform list (max 6), not tied to specific
 * checklist items — each {image_url, caption}. Legal only from
 * awaiting_mechanic_verdict.
 * (`POST /staff/applications/{id}/physical-condition-inspection/verdict`)
 */
export async function submitPciVerdict(applicationId, { verdict, report_text, report_images } = {}) {
  return apiFetch(`/staff/applications/${applicationId}/physical-condition-inspection/verdict`, {
    method: "POST",
    body: { verdict, report_text, report_images: report_images || [] },
  });
}

/**
 * Roadworthiness Express day's-queue / bay-oversight view — filterable by
 * bay + date, unlike the generic GET /staff/queue (which no other type
 * needs, since every other type is location-agnostic). Deliberately not
 * scoped to "unclaimed + my own claimed" — a shared oversight view, not a
 * personal job list. (`GET /staff/rwx/queue`)
 */
export async function staffGetRwxQueue({ bay_id, booking_date, status_filter } = {}) {
  const params = new URLSearchParams();
  if (bay_id) params.set("bay_id", bay_id);
  if (booking_date) params.set("booking_date", booking_date);
  if (status_filter) params.set("status_filter", status_filter);
  return apiFetch(`/staff/rwx/queue?${params.toString()}`, { method: "GET" });
}

/**
 * Staff SLA Countdown and breach monitor
 * (`GET /staff/deadlines/countdown`)
 */
export async function staffGetSlaCountdown({ sla_status, service_key, due, search, page = 1, page_size = 20 } = {}) {
  const params = new URLSearchParams();
  if (sla_status && sla_status !== "all") params.set("sla_status", sla_status);
  if (service_key && service_key !== "all") params.set("service_key", service_key);
  if (due && due !== "all") params.set("due", due);
  if (search) params.set("search", search);
  if (page) params.set("page", page);
  if (page_size) params.set("page_size", page_size);
  return apiFetch(`/staff/deadlines/countdown?${params.toString()}`, { method: "GET" });
}

/**
 * Total aggregate counts across all queue categories (`GET /staff/metrics/counts`).
 */
export async function getStaffCounts() {
  return apiFetch("/staff/metrics/counts", { method: "GET" });
}



/**
 * Dashboard notifications (the bell) for staff, support and admin.
 */
export async function getStaffNotifications(limit = 30) {
  return apiFetch(`/staff-notifications?limit=${limit}`, { method: "GET" });
}

export async function markStaffNotificationsSeen() {
  return apiFetch("/staff-notifications/seen", { method: "POST" });
}
