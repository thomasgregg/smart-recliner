#pragma once

#include "esphome/core/component.h"
#include "esphome/core/hal.h"
#include "esphome/components/i2c/i2c.h"
#include "motion.h"

namespace esphome::wren_recliner {
class BenchController : public Component, public i2c::I2CDevice {
 public:
  void setup() override;
  float get_setup_priority() const override { return setup_priority::HARDWARE; }
  void verify_expander();
  bool expander_ok() const { return expander_ok_; }
  void sample(bool a, bool b, bool fault) { motion_.poll(millis(), a, b, fault || !expander_ok_); }
  std::string reserve(const std::string &direction);
  std::string advance(const std::string &session, const std::string &grant, int sequence);
  void release(const std::string &session) { motion_.release(session); }
  void stop() { motion_.stop(); }
  void acknowledge() { motion_.acknowledge(); }
  bool fault_latched() const { return motion_.fault_latched(); }
  const char *status() const;
  const char *last_reason() const { return motion_.reason(); }

 private:
  wren::Motion motion_;
  std::string grant_;
  bool expander_ok_{false};
};
}  // namespace esphome::wren_recliner
