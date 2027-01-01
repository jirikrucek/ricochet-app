# The security scan of the agent skills, run by `npm run skills:scan`. How to
# update it and handle a finding: docs/guides/dependencies-guide.md, Skill scanner.
FROM python:3.13-slim-bookworm@sha256:e7eb637a371cde6969075753238611dfda78dc9eeea4b5790708ebf4f1addee7
COPY requirements.txt /scanner/
# Only wheels whose hash the file lists, so no package runs code to install.
RUN pip install --no-cache-dir --disable-pip-version-check --only-binary :all: --require-hashes -r /scanner/requirements.txt
COPY policy.yaml /scanner/
USER nobody
ENTRYPOINT ["skill-scanner"]
