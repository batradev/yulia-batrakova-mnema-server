FROM mysql:8.4@sha256:40cbe63f35f4ebcf8261d4bf3eceabce8a7d0043fef38b36315206a0c91a60ea
# Run as mysql directly. The app and health checks use the regular mysql CLI.
RUN rpm -e mysql-shell && rm /usr/local/bin/gosu && \
    microdnf -y --disablerepo='mysql*' update sqlite-libs shadow-utils gnutls && microdnf clean all && \
    command -v mysql && command -v mysqld && command -v mysqldump && chown mysql:mysql /var/lib/mysql /var/run/mysqld
# A stale mirror can return success without supplying the security updates.
RUN require_rpm() { \
      installed=$(rpm -q --qf '%{EPOCHNUM}:%{VERSION}-%{RELEASE}' "$1") || return 1; \
      echo "$1 $installed (minimum $2)"; \
      test "$(rpm --eval "%{lua:print(rpm.vercmp('$installed', '$2'))}")" -ge 0; \
    } && \
    require_rpm sqlite-libs 0:3.34.1-13.el9_9 && \
    require_rpm shadow-utils 2:4.9-17.el9_9.1 && \
    require_rpm gnutls 0:3.8.10-10.el9_9
USER mysql
