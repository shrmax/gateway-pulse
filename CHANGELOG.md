# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Complete initial implementation of `gateway-pulse` library.
- Integrated multiple checkers (`stripe`, `paypal`, `razorpay`, `braintree`, `square`, `adyen`) with the ability to add custom gateways via configuration objects.
- Notification dispatch pipelines out of the box (`slack`, `webhook`, `email`, `pagerduty`, `console`).
- Configurable interval scheduling with intelligent RetryGuard and StateManager tracking sequence thresholds.
- Robust unit testing suite exceeding 80% coverage utilizing `jest` and `nock` over simulated intervals.
- `GatewayEventEmitter` to hook into state transitions reliably (`down`, `degraded`, `up`, `check`, `error`).

### Fixed

- Fixed internal scheduler loops correctly routing states through `RetryGuard` avoiding redundant payload misfires.
