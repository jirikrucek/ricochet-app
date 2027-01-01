# The security scan of the agent skills, run by `npm run skills:scan`. How to
# update it and handle a finding: docs/guides/dependencies-guide.md, Skill scanner.
FROM python:3.15-slim-bookworm@sha256:d774b04182cb28e408cc2857045ca7de23fcd4e813e901ea7c7038c0f43c8017
COPY requirements.txt /scanner/
# Only wheels whose hash the file lists, so no package runs code to install.
RUN pip install --no-cache-dir --disable-pip-version-check --only-binary :all: --require-hashes -r /scanner/requirements.txt
COPY policy.yaml /scanner/
USER nobody
ENTRYPOINT ["skill-scanner"]
