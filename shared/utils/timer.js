class Timer {
  constructor(label = "Task") {
    this.label = label;
    this.start = Date.now();
    console.log(`[Timer] =>  ${this.label} started`);
  }

  lap(marker) {
    const elapsed = ((Date.now() - this.start) / 1000).toFixed(2);
    console.log(`Timer  ${marker}: ${elapsed}s`);
    return parseFloat(elapsed);
  }

  stop() {
    const elapsed = ((Date.now() - this.start) / 1000).toFixed(2);
    const emoji = elapsed <= 8 ? " " : elapsed <= 16 ? "$" : "#";
    console.log(`[Timer] ${emoji} ${this.label} finished in ${elapsed}s`);
    return parseFloat(elapsed);
  }
}

module.exports = Timer;
