import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ROLES,
  DASHBOARD_ALLOWED_ROLES,
  ADMIN_ALLOWED_ROLES,
  ROUTE_PATHS,
  hasRequiredRole,
  getDefaultRouteByRole,
  getSafeRedirectPath,
} from "../src/constants/roles.js";
import {
  slugifyVietnamese,
  isValidSlugFormat,
  parseBudgetValue,
  formatVnd,
} from "../src/utils/weddingHelpers.js";

describe("Frontend Early Test — RBAC Helpers & /w/:slug Validation", () => {
  it("TC-FE-RBAC-01: hasRequiredRole kiểm tra đúng vai trò Guest, Couple và Admin", () => {
    assert.equal(hasRequiredRole(null, DASHBOARD_ALLOWED_ROLES), false);
    assert.equal(hasRequiredRole({ role: ROLES.COUPLE }, DASHBOARD_ALLOWED_ROLES), true);
    assert.equal(hasRequiredRole({ role: ROLES.ADMIN }, DASHBOARD_ALLOWED_ROLES), true);
    assert.equal(hasRequiredRole({ role: ROLES.COUPLE }, ADMIN_ALLOWED_ROLES), false);
    assert.equal(hasRequiredRole({ role: ROLES.ADMIN }, ADMIN_ALLOWED_ROLES), true);
  });

  it("TC-FE-RBAC-02: getDefaultRouteByRole điều hướng đúng trang mặc định theo vai trò", () => {
    assert.equal(getDefaultRouteByRole(ROLES.ADMIN), ROUTE_PATHS.ADMIN);
    assert.equal(getDefaultRouteByRole(ROLES.COUPLE), ROUTE_PATHS.CREATE_EVENT);
  });

  it("TC-FE-RBAC-03: getSafeRedirectPath chống Open Redirect & giữ an toàn đường dẫn sau đăng nhập", () => {
    assert.equal(getSafeRedirectPath("//evil.com/phish", ROLES.COUPLE), ROUTE_PATHS.CREATE_EVENT);
    assert.equal(getSafeRedirectPath("https://evil.com", ROLES.COUPLE), ROUTE_PATHS.CREATE_EVENT);
    assert.equal(getSafeRedirectPath("/login", ROLES.COUPLE), ROUTE_PATHS.CREATE_EVENT);
    assert.equal(getSafeRedirectPath("/admin", ROLES.COUPLE), ROUTE_PATHS.CREATE_EVENT);
    assert.equal(getSafeRedirectPath("/admin", ROLES.ADMIN), "/admin");
    assert.equal(getSafeRedirectPath("/hub?tab=guests", ROLES.COUPLE), "/hub?tab=guests");
  });

  it("TC-FE-W-01: slugifyVietnamese & isValidSlugFormat chuẩn hóa và chặn các slug cấm cho /w/:slug", () => {
    assert.equal(slugifyVietnamese("Đám Cưới Trọng Nhân & Bảo An"), "dam-cuoi-trong-nhan-bao-an");
    assert.equal(isValidSlugFormat("khang-an-2026"), true);
    assert.equal(isValidSlugFormat("a"), false);
    assert.equal(isValidSlugFormat("admin"), false);
    assert.equal(isValidSlugFormat("api"), false);
    assert.equal(isValidSlugFormat("CoDau@ChuRe!"), false);
  });

  it("TC-FE-W-02: parseBudgetValue & formatVnd định dạng chuẩn tiền tệ VNĐ", () => {
    assert.equal(parseBudgetValue("250.000.000 đ"), 250000000);
    assert.equal(formatVnd(250000000), "250.000.000 đ");
  });
});

