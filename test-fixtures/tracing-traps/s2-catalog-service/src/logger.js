module.exports = {
  info: (m) => process.stdout.write(`INFO ${m}\n`),
  error: (m) => process.stderr.write(`ERROR ${m}\n`),
};
