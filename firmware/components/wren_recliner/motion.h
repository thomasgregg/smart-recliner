#pragma once

#include <cstdint>
#include <string>

namespace wren {

enum class Direction { idle, extend, retract };
enum class Owner { none, handset, dashboard };

// Output is intent only. The bench firmware never applies this direction to hardware.
class Motion {
 public:
  static constexpr uint32_t lease_ms = 350;
  static constexpr uint32_t reversal_ms = 50;
  static constexpr uint32_t bench_run_ms = 12000;

  void poll(uint32_t now, bool extend, bool retract, bool fault);
  bool reserve(uint32_t now, const std::string &id, Direction direction);
  bool advance(uint32_t now, const std::string &id, int sequence);
  void release(const std::string &id);
  void stop();
  bool acknowledge();
  Direction direction() const { return direction_; }
  Owner owner() const { return owner_; }
  const char *reason() const { return reason_; }
  bool fault_latched() const { return latched_; }

 private:
  void expire(uint32_t now);
  void cancel(const char *reason);
  void request(uint32_t now, Owner owner, Direction direction);
  void track_off(uint32_t now);

  bool neutral_required_{true}, raw_fault_{false}, latched_{false};
  bool held_{false}, previously_drove_{false}, off_pending_{false};
  uint32_t stopped_{0}, run_start_{0}, grant_{0}, authorized_from_{0};
  int next_sequence_{0};
  std::string session_;
  Direction requested_{Direction::idle}, direction_{Direction::idle};
  Owner owner_{Owner::none};
  const char *reason_{"Startup"};
};

}  // namespace wren
