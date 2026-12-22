import { expect, it } from "vitest"
import { agruparIp } from "@/servidor/limites"

it("agrupa IPv6 por /64 y deja IPv4 igual", () => {
  expect(agruparIp("190.1.2.3")).toBe("190.1.2.3")
  expect(agruparIp("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2")
  expect(agruparIp("2001:db8:1:2::9")).toBe("2001:db8:1:2")
  expect(agruparIp("2001:0db8::1")).toBe("2001:db8:0:0")
  expect(agruparIp("::ffff:1.2.3.4")).toBe("::ffff:1.2.3.4")
})
