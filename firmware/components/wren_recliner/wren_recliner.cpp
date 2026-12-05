#include "wren_recliner.h"

#include "esphome/core/hal.h"
#include "esp_random.h"
#include <cstdio>

namespace esphome::wren_recliner {
namespace {
constexpr uint8_t output_register = 1;
constexpr uint8_t configuration_register = 3;
constexpr uint8_t all_motor_bits_off = 0;
constexpr uint8_t unused_pins_as_inputs = 0xc0;

std::string new_token() {
  char id[33];
  std::snprintf(id, sizeof(id), "%08x%08x%08x%08x", unsigned(esp_random()),
                unsigned(esp_random()), unsigned(esp_random()), unsigned(esp_random()));
  return id;
}
}

void BenchController::setup() {
  // Preload the latch before changing direction. There is deliberately no
  // function in this firmware that writes an active motor bit.
  if (!write_byte(output_register, all_motor_bits_off) ||
      !write_byte(configuration_register, unused_pins_as_inputs)) {
    motion_.poll(millis(), false, false, true);
    return;
  }
  verify_expander();
}

void BenchController::verify_expander() {
  uint8_t outputs, config;
  expander_ok_ = read_byte(output_register, &outputs) &&
                 read_byte(configuration_register, &config) &&
                 outputs == all_motor_bits_off && config == unused_pins_as_inputs;
  if (!expander_ok_) {
    motion_.poll(millis(), false, false, true);
    write_byte(output_register, all_motor_bits_off);
  }
}

std::string BenchController::reserve(const std::string &direction) {
  wren::Direction desired = wren::Direction::idle;
  if (direction == "extend") desired = wren::Direction::extend;
  if (direction == "retract") desired = wren::Direction::retract;
  auto session = new_token();
  if (!motion_.reserve(millis(), session, desired)) return {};
  grant_ = session;
  return session;
}

std::string BenchController::advance(const std::string &session, const std::string &grant, int sequence) {
  if (grant != grant_ || !motion_.advance(millis(), session, sequence)) return {};
  grant_ = new_token();
  return grant_;
}

const char *BenchController::status() const {
  if (motion_.fault_latched()) return "Fault latched";
  if (motion_.direction() == wren::Direction::idle) return "Bench idle";
  const bool extend = motion_.direction() == wren::Direction::extend;
  if (motion_.owner() == wren::Owner::handset)
    return extend ? "Handset A preview" : "Handset B preview";
  return extend ? "Dashboard extend preview" : "Dashboard retract preview";
}
}  // namespace esphome::wren_recliner
