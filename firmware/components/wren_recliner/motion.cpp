#include "motion.h"

namespace wren {
void Motion::cancel(const char *reason) {
  if (direction_ != Direction::idle) off_pending_ = true;
  direction_ = Direction::idle;
  owner_ = Owner::none;
  session_.clear();
  requested_ = Direction::idle;
  reason_ = reason;
}

void Motion::track_off(uint32_t now) {
  if (off_pending_) {
    stopped_ = now;
    off_pending_ = false;
  }
}

void Motion::request(uint32_t now, Owner owner, Direction desired) {
  track_off(now);
  if (previously_drove_ && now - stopped_ < reversal_ms && direction_ == Direction::idle)
    return;
  if (direction_ == Direction::idle) {
    run_start_ = now;
    previously_drove_ = true;
  }
  direction_ = desired;
  owner_ = owner;
}

void Motion::expire(uint32_t now) {
  if (!session_.empty() && now - authorized_from_ >= lease_ms)
    cancel("Dashboard hold expired");
  if (direction_ != Direction::idle && now - run_start_ >= bench_run_ms) {
    neutral_required_ = held_;
    cancel("Bench run limit");
  }
  track_off(now);
}

void Motion::poll(uint32_t now, bool extend, bool retract, bool fault) {
  raw_fault_ = fault;
  held_ = extend || retract;
  expire(now);
  if (fault) {
    if (!latched_) cancel("Hardware fault");
    latched_ = true;
    neutral_required_ = true;
    return;
  }
  if (latched_) return;
  if (extend && retract) {
    cancel("Conflicting handset inputs");
    neutral_required_ = true;
    return;
  }
  if (!held_) neutral_required_ = false;
  if (neutral_required_) return;
  if (held_) {
    const auto desired = extend ? Direction::extend : Direction::retract;
    if (!session_.empty() || (direction_ != Direction::idle && direction_ != desired))
      cancel("Handset takeover");
    request(now, Owner::handset, desired);
  } else if (owner_ == Owner::handset) {
    cancel("Handset released");
  } else if (!session_.empty() && next_sequence_ > 0) {
    request(now, Owner::dashboard, requested_);
  }
}

bool Motion::reserve(uint32_t now, const std::string &id, Direction direction) {
  expire(now);
  if (id.empty() || direction == Direction::idle || !session_.empty() || latched_ ||
      neutral_required_ || held_ || owner_ != Owner::none) return false;
  session_ = id;
  next_sequence_ = 0;
  grant_ = authorized_from_ = now;
  requested_ = direction;
  return true;
}

bool Motion::advance(uint32_t now, const std::string &id, int sequence) {
  expire(now);
  if (session_.empty() || id != session_ || sequence != next_sequence_) return false;
  authorized_from_ = grant_;
  grant_ = now;
  ++next_sequence_;
  request(now, Owner::dashboard, requested_);
  return true;
}

void Motion::release(const std::string &id) {
  if (!session_.empty() && id == session_) cancel("Dashboard released");
}

void Motion::stop() {
  cancel("Stop pressed");
  neutral_required_ = true;
}

bool Motion::acknowledge() {
  if (raw_fault_ || held_ || !latched_) return false;
  latched_ = false;
  neutral_required_ = true;
  reason_ = "Fault acknowledged";
  return true;
}
}  // namespace wren
