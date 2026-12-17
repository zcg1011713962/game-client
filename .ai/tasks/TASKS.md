# Seven-Day Sign-In Tasks / 七天签到任务拆分

## Phase 01: Technical Design / 技术设计

- [x] Complete PRD and business rules
- [x] Complete low-fidelity prototype
- [x] Complete high-fidelity UI reference
- [x] Define `db_activity_config`
- [x] Define `db_activity_sign_in_record`
- [x] Define API contract
- [x] Define `SevenDaySignInPopup` node structure

## Phase 02: Server Persistence / 服务端持久化

- [x] Execute `db_activity_sign_in_record.sql`
- [x] Generate `DbActivitySignInRecord` persistence classes
- [ ] Manually compile and confirm generated classes
- [ ] Add activity configuration JSON DTO
- [ ] Add numeric enum conversion and validation

## Phase 03: Server Business Logic / 服务端业务逻辑

- [ ] Implement `SevenDaySignInService`
- [ ] Query activity configuration by `activityId`
- [ ] Calculate cycle start and current sign-in day
- [ ] Query claimed days
- [ ] Implement idempotent claim transaction
- [ ] Grant coin reward through the existing asset service
- [ ] Add status and claim Controllers
- [ ] Add API documentation

## Phase 04: Client Prefab / 客户端预制体

- [ ] Create `SevenDaySignInPopup.prefab`
- [ ] Create reusable `DayItem` structure
- [ ] Bind `ClaimButton` to `CommonButtonGold`
- [ ] Bind `CloseButton`
- [ ] Add Chinese and English Labels
- [ ] Add claimed, available and locked visual states

## Phase 05: Client Logic / 客户端逻辑

- [ ] Add sign-in API client methods
- [ ] Bind `HallMain/TaskArea/ExpandPanel/ActivityList/SignInItem`
- [ ] Open popup from `SignInItem`
- [ ] Render server status without local business calculation
- [ ] Disable duplicate claim clicks
- [ ] Refresh coin balance after successful claim
- [ ] Refresh red dot after claim

## Phase 06: Integration / 联调

- [ ] Verify login and authorization
- [ ] Verify status response rendering
- [ ] Verify successful claim
- [ ] Verify duplicate claim behavior
- [ ] Verify server restart persistence
- [ ] Verify activity disabled and expired states
- [ ] Verify Chinese and English layout

## Phase 07: Validation and Acceptance / 验收

- [ ] Run client Prefab and encoding checks
- [ ] Run server encoding and SQL checks
- [ ] Developer manually compiles Java modules
- [ ] Cocos runtime verification
- [ ] Human product acceptance
- [ ] Record final decisions in Context and Skills
