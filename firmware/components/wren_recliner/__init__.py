import esphome.codegen as cg
import esphome.config_validation as cv
from esphome.components import i2c
from esphome.const import CONF_ID

DEPENDENCIES = ["i2c"]
wren = cg.esphome_ns.namespace("wren_recliner")
BenchController = wren.class_("BenchController", cg.Component, i2c.I2CDevice)
CONFIG_SCHEMA = cv.Schema({
    cv.GenerateID(): cv.declare_id(BenchController),
}).extend(cv.COMPONENT_SCHEMA).extend(i2c.i2c_device_schema(0x21))


async def to_code(config):
    controller = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(controller, config)
    await i2c.register_i2c_device(controller, config)
