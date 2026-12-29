// The programs in the Colab notebook of each chapter. `npm run check` makes chapter-N.ipynb from this list.
// A program is taken from the notes by its name. Only programs that are not in the notes are written out here, under `code`.
//   typed   what the student would type at the keyboard      files   several files, in the order to compile
//   data    files that the program reads, by name
//   plot    Python that draws the result                     tries   what to change; keep answers out

const flight = `program flight_table
  use constants, only: wp
  use motion, only: move
  use forces, only: air
  implicit none
  real(wp) :: x, v
  integer :: second

  x = 3000.0_wp
  v = 0.0_wp
  write (*, '(a)') " time   height    speed"
  do second = 0, 40
    write (*, '(i5, f9.1, f9.2)') second, x, abs(v)
    call move(air, 80.0_wp, x, v, 1.0_wp, 1000)
  end do
end program flight_table`;

export default {
  site: "https://mavensgroup.github.io/physics/",
  chapters: {
    1: {
      programs: [
        {
          name: "parity",
          title: "Even or odd?",
          about: "The flowchart with one decision, as a program. `mod(n, 2)` is the remainder after dividing by 2.",
          tries: ["Change `n` to 7, to 0 and to -3. Say each time what will be printed before you run it.", "Change the test so that the program says whether `n` can be divided by 3."],
        },
        {
          name: "warmest",
          title: "The warmest of three readings",
          about: "Keep the largest value so far, and replace it when a larger one comes along. This is the algorithm of the notes, line by line.",
          code: {
            warmest: `program warmest
  implicit none
  real :: t1, t2, t3, largest

  t1 = 21.4
  t2 = 23.9
  t3 = 22.6

  largest = t1                          ! the warmest so far
  if (t2 > largest) largest = t2
  if (t3 > largest) largest = t3

  write (*, '(a, f6.1)') "Warmest:", largest
end program warmest`,
          },
          tries: ["Put the warmest reading first, then last. Does the program still find it?", "Use three temperatures below zero.", "Make it find the coldest reading. How many lines must change?"],
        },
        {
          name: "prime",
          title: "Is it a prime?",
          about: "Try the divisors 2, 3, 4, ... and stop as soon as one fits, or when the divisor times itself is larger than `n`.",
          code: {
            prime: `program prime
  implicit none
  integer :: n, d

  n = 221
  d = 2
  do while (d * d <= n)
    if (mod(n, d) == 0) exit            ! a divisor: stop looking
    d = d + 1
  end do

  if (n < 2) then
    write (*, '(i0, a)') n, " is not a prime"
  else if (d * d <= n) then
    write (*, '(i0, a, i0)') n, " is not a prime: it can be divided by ", d
  else
    write (*, '(i0, a)') n, " is a prime"
  end if
end program prime`,
          },
          tries: ["Try 2, 1, 97 and 1001.", "Trace the program by hand for `n = 35`. Then add `write (*, *) d` as the first line inside the loop and compare.", "Why is it enough to go on until `d * d` is larger than `n`?"],
        },
        {
          name: "skydiver_drag",
          title: "A skydiver, with and without air",
          about: "The first simulation of the course: the speed is changed a little, 1500 times.",
          plot: `
t, vacuum, drag = table("skydiver_drag")
plt.plot(t, vacuum, "o--", label="without air")
plt.plot(t, drag, "o-", label="with air")
plt.xlabel("time (s)"); plt.ylabel("speed (m/s)"); plt.legend()`,
          tries: ["Double the mass. Does the heavier skydiver fall faster?", "Set `cd` to zero. Which two columns must now agree?", "Open the parachute: make `cd` a hundred times larger, and `dt` 0.001 with it."],
        },
        {
          name: "pendulum",
          title: "Over the top",
          about: "A pendulum let go at 120 degrees. Nobody pushes it, and still it goes over the top. Watch the energy, which should stay at 0.5.",
          tries: ["Exchange the two lines that change `angle` and `speed`. What does the energy do now?", "Put the lines back, and make `dt` ten times smaller with ten times as many steps. Is the method cured, or only slower to fail?", "Start at 20 degrees. How long would you have believed this program?"],
        },
        {
          name: "pendulum_period",
          title: "How long does it really take?",
          about: "The period for eight starting angles, beside the formula for small ones.",
          plot: `
start, period, formula = table("pendulum_period")
plt.plot(start, period, "o-", label="program")
plt.plot(start, formula, "--", label="formula for small angles")
plt.xlabel("starting angle (degrees)"); plt.ylabel("period (s)"); plt.legend()`,
          tries: ["Take the pendulum to the Moon, where g is 1.62. Do the two columns keep the same ratio?", "What happens when the starting angle comes close to 180 degrees? Try 175 and 179."],
        },
        {
          name: "fibonacci_watch",
          title: "The overflow trap",
          about: "Every Fibonacci number is the sum of the two before it. So how can one of them be negative?",
          tries: ["Which is the last correct line? Compare it with 2 147 483 647, the largest 32-bit integer.", "Change `i >= 45` to `i >= 40`. Do the numbers grow evenly up to the accident?"],
        },
        {
          name: "bits",
          title: "What an integer looks like inside",
          about: "The format `b8.8` prints the eight bits of a small integer. Look at how -1 is stored, and compare 3 with -3.",
          code: {
            bits: `program bits
  use, intrinsic :: iso_fortran_env, only: int8
  implicit none
  integer :: n

  do n = -4, 4
    write (*, '(i4, 3x, b8.8)') n, int(n, int8)
  end do
  write (*, '(a, i0)') "Largest number in 8 bits: ", huge(1_int8)
end program bits`,
          },
          tries: ["Before you change anything, write down the bits of 5 and of -5. Then let the loop run from -5 to 5.", "Let the loop run from 120 to 127. What does the first bit tell you?"],
        },
      ],
    },
    2: {
      programs: [
        {
          name: "better_hello",
          title: "The first program",
          about: "Every program has the same frame: `program`, `implicit none`, declarations, statements, `end program`.",
          tries: ["Misspell a variable name and read what the compiler says. Which line does it point to?", "Take out `implicit none` as well and compile again. Is that better or worse?"],
        },
        {
          name: "free_fall",
          title: "Reading a number",
          about: "The program asks for a height. In the second cell, the `'20'` after `printf '%s\\n'` is typed for you.",
          typed: "20",
          tries: ["Drop the ball from 5, 20 and 80 metres by changing that number. By what factor does the time grow?", "What happens with a height of -5? What does `NaN` mean?"],
        },
        {
          name: "shapes",
          title: "How a number looks",
          about: "Three numbers from the physics of solids, in the four formats for real numbers.",
          tries: ["Print the energy at room temperature with `f12.6`. Are all digits back?", "How wide must `f` be for the electrons in copper? Try until the stars are gone.", "Print -0.001 with `f6.2`. Explain what you see."],
        },
        {
          name: "mixed",
          title: "Integers and reals in one line",
          about: "Two integers divided give an integer. Follow each line of the output back to its line in the program. The compiler warns that a fraction may be lost. Here that is the point.",
          tries: ["Predict `7 / 2 * 2` and `2 * 7 / 2`, then add both to the program.", "Add a line that prints `1 / 2 * 9.81_wp`. Repair it by changing only the `1`."],
        },
        {
          name: "projectile",
          title: "A thrown ball",
          about: "The built-in functions want angles in radians. Find the line that changes degrees into radians.",
          tries: ["At which angle does the ball fly farthest? Try a few.", "Find two different angles that reach the same distance."],
        },
        {
          name: "literal_trap",
          title: "The missing _wp",
          about: "One of the two values of pi has lost half its digits, because three characters are missing.",
          tries: ["From which digit on is `pi_bad` wrong?", "Add 0.5 ten times in place of 0.1, and print `s - 5.0_wp`. Why is the result now exact?"],
        },
        {
          name: "three_pis",
          title: "The same number in three kinds",
          about: "The first lines ask for the same number of digits. Not every kind has them.",
          tries: ["Mark the first wrong digit in each line. Pi is 3.14159265358979323846264338327950288.", "Print `pi4 * 1.0_real64`. Do the digits come back?", "Look at the last line. Is the list the same as in the notes?"],
        },
        {
          name: "one_line",
          title: "Which digits are true?",
          about: "The speed of an electron after 10,000 volts. Change the kind in the second line, and nothing else.",
          tries: ["Run it with `real32`, `real64` and `real128`. Mark the digits that stay.", "Take an energy of 1.0e-4 eV. How many digits does each kind get right now? Which step loses them?"],
        },
        {
          name: "find_epsilon",
          title: "The smallest step above 1",
          about: "Halve a number until adding it to 1 changes nothing.",
          tries: ["How many halvings does it take? Compare with the number of bits in the fraction of a `real64`.", "Change `real64` to `real32` at the top, and run it again."],
        },
        {
          name: "cancel_table",
          title: "Watching digits disappear",
          about: "`sqrt(x + 1) - sqrt(x)` subtracts two numbers that are almost equal. The last column shows how wrong the result is, compared with a formula that does not subtract. The loop is explained in Chapter 4.",
          code: {
            cancel_table: `program cancel_table
  use, intrinsic :: iso_fortran_env, only: wp => real64
  implicit none
  real(wp) :: x, naive, stable
  integer :: k

  write (*, '(a)') "           x         naive        stable   relative error"
  do k = 0, 16
    x = 10.0_wp**k
    naive = sqrt(x + 1.0_wp) - sqrt(x)
    stable = 1.0_wp / (sqrt(x + 1.0_wp) + sqrt(x))
    write (*, '(es12.1, 2es14.5, es17.2)') x, naive, stable, abs(naive - stable) / stable
  end do
end program cancel_table`,
          },
          plot: `
x, naive, stable, error = table("cancel_table")
plt.loglog(x, [max(e, 1e-17) for e in error], "o-")
plt.xlabel("x"); plt.ylabel("relative error"); plt.title("Every power of ten in x costs a digit")`,
          tries: ["Where is the result completely wrong? What has happened to the 1 in `x + 1` there?", "Change `real64` to `real32`. How far do you get now?"],
        },
        {
          name: "moderator",
          title: "Slowing a neutron",
          about: "A derived type keeps a name, a mass and a velocity together.",
          tries: ["Use hydrogen (1.00728) and lead (207.98) in place of carbon. Which one slows the neutron best?", "Which two printed numbers must add up to 1, whatever the nucleus is?"],
        },
      ],
    },
    3: {
      programs: [
        {
          name: "conditions",
          title: "True or false?",
          about: "A condition is a value like any other. It can be stored and printed.",
          tries: ["Cover the output. Write `T` or `F` beside each line of the program, then compare.", "Add a line with a condition that is true only for numbers between 10 and 20."],
        },
        {
          name: "sphere_field",
          title: "Inside or outside a charged sphere",
          about: "Two formulas, and one question that decides between them. The drawing runs the program 60 times, each time with another distance.",
          typed: "0.05",
          plot: `
r = [0.005 * i for i in range(1, 61)]
field = [float(run("sphere_field", str(x)).split("Field:")[1].split()[0]) for x in r]
plt.plot(r, field, ".-"); plt.axvline(0.10, linestyle=":", color="gray")
plt.xlabel("distance from the centre (m)"); plt.ylabel("field (N/C)")`,
          tries: ["Use 0.05, 0.10 and 0.20. Which branch runs each time?", "Turn `<` into `>` in the condition, and run all cells of this program again. How does the drawing give the mistake away?"],
        },
        {
          name: "pipe_flow",
          title: "Three kinds of flow",
          about: "The conditions are tried from the top, and the first true one wins.",
          typed: "0.1",
          tries: ["Find speeds for all three answers.", "Exchange the first two conditions together with their messages. Which answer can now never appear?"],
        },
        {
          name: "quadratic",
          title: "Every quadratic equation",
          about: "Type `a`, `b` and `c`. One decision stands inside another. The compiler warns about comparing real numbers with `==`. Here it is right to do so, because only an exact zero is a special case.",
          typed: "1 -3 2",
          tries: ["Find numbers that reach each of the five messages. Five runs, no fewer.", "Use `1 -1e8 1`. Put both roots back into the equation by hand. Are they right?"],
        },
        {
          name: "orbital",
          title: "Choosing from a list",
          about: "`select case` compares one value with a list of possibilities.",
          typed: "2",
          tries: ["Try 0, 3, 7 and -1.", "Add a case that calls 4 a g orbital. Which other line must you change, and what does the compiler say if you forget it?"],
        },
        {
          name: "to_kelvin",
          title: "Any temperature in kelvin",
          about: "Here the choice depends on a letter, small or capital.",
          typed: "100 C",
          tries: ["Use `212 F` and `373.15 K`. What should come out?", "Try `20 X`.", "Make the program refuse temperatures below absolute zero."],
        },
        {
          name: "safe_speed",
          title: "Turning away bad input",
          about: "A good program stops with a clear message. It does not go on with nonsense.",
          typed: "2.5",
          tries: ["Type `fast`, `-3` and `NaN`. Which line catches which?", "Type `1e400`. Then add the guard with `ieee_is_finite` from the notes.", "Take out the first check and type `fast` again. What do you see now?"],
        },
      ],
    },
    4: {
      programs: [
        {
          name: "balmer",
          title: "The lines of hydrogen",
          about: "One pass of the loop for each line of the spectrum.",
          tries: ["Let the loop run to 20. Which wavelength do the lines crowd towards?", "Change the program to the Lyman series: 1 in place of 1/4, starting at `n = 2`. Can you see that light?"],
        },
        {
          name: "ion_chain",
          title: "Adding a thousand terms",
          about: "Set the total to zero before the loop, and add to it inside.",
          tries: ["Use 10, 100 and 10000 terms. How does the error shrink?", "Move `total = 0.0_wp` into the loop. Say what will be printed before you run it."],
        },
        {
          name: "bounce",
          title: "Until the ball is almost at rest",
          about: "Nobody knows the number of passes beforehand, so the loop waits for a condition.",
          tries: ["Drop the ball from 5 cm. How many passes does the loop make?", "Change 0.64 to 0.9. Guess the number of bounces first."],
        },
        {
          name: "mean_temp",
          title: "Reading until the end",
          about: "`cycle` skips one reading, and `exit` ends the list. In the second cell, each reading stands between quotation marks and is typed on a line of its own.",
          typed: "21.5\n-300\n22.5\n23.0\nend",
          tries: ["Which reading was left out, and why?", "Send only `end`. Does the program divide by zero?", "Change `22.5` to `2x.5`, and then to `22,5`. What does the program make of each, and how would you notice?"],
        },
        {
          name: "kepler",
          title: "An equation without a formula",
          about: "Put a guess in, get a better one out, and stop when it no longer changes.",
          tries: ["Set the eccentricity to 0. How many passes are needed, and why?", "Set it to 0.9. Look at how the last digits settle."],
        },
        {
          name: "box_states",
          title: "Counting quantum states",
          about: "One loop inside another. The number of passes is the product of the two.",
          tries: ["What does the last column approach?", "How many times does the innermost line run when `R` is 1000? Would you try 100000?"],
        },
        {
          name: "cooling",
          title: "Coffee, step by step",
          about: "The same ten minutes, cut into more and more steps.",
          plot: `
steps, temperature, error = table("cooling")
plt.loglog(steps, [abs(e) for e in error], "o-")
plt.xlabel("number of steps"); plt.ylabel("error (degrees)"); plt.title("Ten times the steps, a tenth of the error")`,
          tries: ["Let the coffee stand for 60 minutes. What must the temperature be close to?", "Start with only 1 step (`n = 1`), and then with 1 step and `k = 0.3`. What goes wrong?"],
        },
      ],
    },
    5: {
      programs: [
        {
          name: "spread_whole",
          title: "Mean and spread without a loop",
          about: "Whole arrays in one line each. `x - mean` subtracts the mean from every element.",
          tries: ["Add a sixth reading. In how many places must you change something?", "Make one reading 98.1 by mistake. Which suffers more, the mean or the spread?"],
        },
        {
          name: "sections",
          title: "Parts of an array",
          about: "First, last and step: `a(1:8:2)` takes every second element.",
          tries: ["Predict `a(2:8:3)` and `a(6:2:-2)`, then print them.", "Print `a(0)`. What does the program say, and which compiler option made it say so?"],
        },
        {
          name: "hot_rod",
          title: "Heat along a rod",
          about: "One end is hot, the other cold. Each point moves towards the mean of its neighbours.",
          plot: `
columns = table("hot_rod")
steps, temperatures = columns[0], list(zip(*columns[1:]))
for step, row in zip(steps, temperatures):
    plt.plot(range(len(row)), row, "o-", label=f"step {int(step)}")
plt.xlabel("point"); plt.ylabel("temperature"); plt.legend()`,
          tries: ["Print step 10 and step 30 too. How does the line straighten?", "Heat the right end as well: set `old(n)` to 100. What is the final state?"],
        },
        {
          name: "rotate",
          title: "Turning a vector",
          about: "`matmul` is the matrix product. A rotation must not change the length.",
          tries: ["Turn by 90 degrees. Where should the vector point?", "Replace `matmul(turn, turn)` by `turn * turn`. Is the result still a rotation?"],
        },
        {
          name: "any_number",
          title: "A list that grows",
          about: "The array becomes one longer with every reading.",
          typed: "9.79\n9.84\n9.80\n9.86\n9.81\nend",
          tries: ["Send ten readings of your own.", "Send only one. Which line refuses, and why must it?"],
        },
        {
          name: "masks",
          title: "Picking out the good readings",
          about: "A mask is an array of true and false. It says which elements count.",
          tries: ["Add a line that finds the coldest good reading.", "Change the program so that readings above 22 are left out too. How many remain?"],
        },
        {
          name: "well",
          title: "A choice for every box",
          about: "`where`, `elsewhere` and `end where`: the potential of a thin layer in a semiconductor.",
          tries: ["Give the electron an energy of 0.2 eV. Which line must you change so that no root of a negative number is taken?", "Take away the `where` in front of `k = sqrt(1.0_wp - v)`. What appears outside the crystal?"],
        },
        {
          name: "samples",
          title: "A table, one direction at a time",
          about: "Four samples at three temperatures. `dim` says which direction disappears.",
          tries: ["Predict the shape of `sum(m, dim=1)` and of `sum(m, dim=2)`. Then print `shape(...)` of both.", "Leave out `mask=good`. Which of the three means is spoiled?"],
        },
        {
          name: "alloy",
          title: "Brass, filled by chance",
          about: "Brass: every place gets zinc with probability 0.3, and copper otherwise. Two neighbours are both zinc with probability 0.09.",
          tries: ["Run it twice. Then write `repeatable=.false.` and run it twice again.", "Take c = 0.5. Say what the last column should be before you look.", "Shift with `dim=2`. Should the last column change?"],
        },
        {
          name: "cube",
          title: "A third direction",
          about: "Sixty-four spins in four layers. Each layer is a strong magnet, and the whole is none.",
          tries: ["Turn over every second plane along x in place of z. Must the energy change?", "Turn one single spin over. By how much does the energy change?"],
        },
        {
          name: "sun_moves",
          title: "Does the Sun stand still?",
          about: "An array of bodies. `s%mass` is the array of all their masses.",
          tries: ["Put Saturn on the other side, with a negative distance. Is the centre still outside the Sun?", "Leave out Saturn. How much of the effect is due to Jupiter alone?"],
        },
      ],
    },
    6: {
      programs: [
        {
          name: "shell_short",
          title: "One factorial, used three times",
          about: "Three electrons in the ten places of a d shell: permutations and combinations with one function.",
          tries: ["Put two electrons into a p shell, which has six places. Work it out by hand first.", "Change `k` inside the function, for example with `k = k + 1`. Read the message."],
        },
        {
          name: "d_shell",
          title: "A function that calls a function",
          about: "`choose` calls `factorial`. The program calls only `choose`.",
          tries: ["Write `choose(r, 10)` in place of `choose(10, r)`. Does the compiler object? What comes out?", "Print `choose(30, 15)` with the format `'(i0)'`. The true answer is 155117520. Then replace the function by the better one from the notes."],
        },
        {
          name: "flights",
          title: "One call, three results",
          about: "A subroutine gives its answers back through `intent(out)` arguments.",
          tries: ["Throw the ball on the Moon, where g is 1.62. By what factor does the distance grow?", "Add a fourth result: the speed at the highest point."],
        },
        {
          name: "slow_down",
          title: "In and out of the same box",
          about: "`collide` changes the velocities that it is given: `intent(inout)`.",
          tries: ["Use hydrogen (1.00728) in place of carbon. How many hits are needed now?", "Give `0.0_wp` in place of `v_carbon` in the call, and read the message."],
        },
        {
          name: "memory",
          title: "The total that will not go back to zero",
          about: "This program is wrong on purpose. The same question gets two answers.",
          tries: ["Call the function a third time. Predict the answer.", "Repair it by moving one thing. Then check with three calls."],
        },
        {
          name: "two_lists",
          title: "Lists of any length",
          about: "`x(:)` takes an array of any length, and `size(x)` says how long it is.",
          tries: ["Add a third group with four readings of your own.", "Add a function `spread_of_mean(x)`: the standard deviation divided by the square root of the number of readings."],
        },
        {
          name: "plate",
          title: "An array changed in place",
          about: "One step of heat, for a rod of any length and for one column of a table. The working copy is an automatic array.",
          tries: ["Warm the third column too.", "Hand over a row, `sheet(2, :)`. Does the subroutine notice?", "Do 500 steps in place of 50. What is the rod now?"],
        },
        {
          name: "magnets",
          title: "Putting things in order",
          about: "Four magnets, sorted by Curie temperature. Only the list `order` is sorted; the data stay where they are.",
          tries: ["Sort from the highest temperature to the lowest. How few signs must you change?", "Add a fifth magnet of your own."],
        },
        {
          name: "half_way",
          title: "Giving back bad news",
          about: "Three samples, two of them difficult. The subroutine reports, and the program decides.",
          tries: ["Take away the `if` after the call. What does the program say about sample 2?", "Add a third kind of trouble: fewer than two readings."],
        },
        {
          name: "fermi_levels",
          title: "Arguments with names",
          about: "How likely is it that a state is filled? The temperature may be left out, and then it is 300 K.",
          tries: ["Give the energy equal to the level. What must come out, at any temperature?", "Leave out `level` and read the message.", "Make `level` optional too, with 5.0 as the usual value. Can you now give the energy and the temperature only?"],
        },
        {
          name: "test_kepler",
          title: "Testing one piece alone",
          about: "A program whose only job is to test a function.",
          tries: ["Break the function on purpose: write `m - ecc * sin(e_old)`. Which tests notice, and which do not?", "Add a test of your own whose answer you know."],
        },
        {
          name: "mercury",
          title: "Mercury round the Sun",
          about: "The tested pieces, put together.",
          plot: `
day, x, y, distance = table("mercury")
plt.plot(x, y, "o-"); plt.plot(0, 0, "o", color="orange", markersize=14)
plt.axis("equal"); plt.xlabel("x (AU)"); plt.ylabel("y (AU)")`,
          tries: ["Print 40 positions in place of 9, and draw again. Where do the points lie closest together?", "Set the eccentricity to 0, then to 0.6."],
        },
      ],
    },
    7: {
      programs: [
        {
          name: "two_orbits",
          title: "A first module",
          about: "Two files now. The module holds the function, and the program uses it.",
          files: ["kepler", "two_orbits"],
          tries: ["Look at the new files with `!ls` in a cell of your own. Which one ends in `.mod`?", "Add `private` and `public :: solve_kepler` to the module. Does the program still compile? Then leave out the `public` line."],
        },
        {
          name: "wrong_order",
          title: "The wrong order, on purpose",
          about: "The program comes before its module here, so this cell **must fail**. Learn to know the message.",
          files: ["kepler", "two_orbits"],
          order: ["two_orbits", "kepler"],
          before: "!rm -f kepler.mod",
          tries: ["Run the cell a second time without its first line. Does it work now, and why? Is that a good reason to forget about the order?", "Leave out `kepler.f90` altogether. Which other message do you get?"],
        },
        {
          name: "hydrogen",
          title: "Constants, checked by an atom",
          about: "Type each constant once, then test all of them against hydrogen.",
          files: ["constants", "hydrogen"],
          tries: ["Work out the energy for an electron that is 207 times heavier, a muon.", "Try to change a constant in the program: `pi = 3.0_wp`. What does the compiler say?"],
        },
        {
          name: "proton",
          title: "Vectors with their own signs",
          about: "`+`, `*`, `.dot.` and `.cross.` for vectors, almost as on paper.",
          files: ["constants", "vectors", "proton"],
          tries: ["Let the proton move along the magnetic field. What must the force be?", "Add an operator `-` for vectors to the module. Which lines can you copy, and what must change in the `public` line?"],
        },
        {
          name: "two_motions",
          title: "One loop, two forces",
          about: "`move` is handed a function: first the spring, then the air.",
          files: ["constants", "motion", "forces", "two_motions"],
          tries: ["Use 100 steps in place of 100000. Which of the two results suffers more?", "Add a third force to the module `forces`: plain gravity without air. Compare the speed with $gt$."],
        },
        {
          name: "flight_table",
          title: "The skydiver, second by second",
          about: "The same modules, untouched, in a new program. Only this short file had to be written.",
          files: ["constants", "motion", "forces", "flight_table"],
          code: { flight_table: flight },
          plot: `
second, height, speed = table("flight_table")
plt.plot(second, speed)
plt.xlabel("time (s)"); plt.ylabel("speed (m/s)")`,
          tries: ["The speed rises, and then falls a little. Why?", "Let a child of 30 kg jump: you must change the mass in two places. Which two, and how could you improve the module so that one is enough?"],
        },
      ],
    },
    8: {
      programs: [
        {
          name: "weiss",
          title: "A magnet, written to a file",
          about: "The magnetisation of iron in the theory of Weiss. On the screen there is one line; the results are in `curve.txt`.",
          plot: `
rows = [line.split() for line in open("curve.txt") if not line.startswith("#")]
plt.plot([float(r[0]) for r in rows], [float(r[1]) for r in rows], "o-")
plt.xlabel("T (K)"); plt.ylabel("magnetisation m")`,
          tries: ["Look into the file with `!cat curve.txt` in a cell of your own.", "Take steps of 10 K between 900 and 1100 K. How does the curve come down to zero?", "Change `replace` to `new`, and run the program twice."],
        },
        {
          name: "digits",
          title: "What survives a file",
          about: "A number is written in three ways and read back.",
          tries: ["Add `(f20.16)` to the list. Is that enough digits for 2/3? And for 2/3000?", "Let `x` be 1.0e-7. Which format loses everything?"],
        },
        {
          name: "columns",
          title: "A straight table",
          about: "Formats for whole lines: a table, a list with commas, and a file name.",
          tries: ["Add cobalt as a third metal, with 0.99 everywhere. Which formats must you change?", "Take away the colon in `*(g0, :, \", \")`. What changes at the end of the line?"],
        },
        {
          name: "glued",
          title: "Numbers that touch",
          about: "Three forces without a blank between two of them. Only a format can take them apart.",
          tries: ["Write ` 7250` in place of `7.250` in the text, so that the places stay the same. What is read with `f8.3`, and what with `f8.0`?"],
        },
        {
          name: "trusting",
          title: "Reading, the trusting way",
          about: "The list is not real data: the numbers are made up. It has two bad lines. This program does not notice, and that is the point.",
          data: { "measured.txt": `# iron in a small field, first run
# T (K)   M (MA/m)
 300.0    1.71
 400.0    1.66
 500.0    1.59
 600.0
 700.0    1.38
 80O.0    1.21
 900.0    0.95
1000.0    0.50` },
          tries: ["Where does the magnetisation of 700 come from?", "Repair the line of 600 degrees in the file: write 1.50. How far does the program get now?"],
        },
        {
          name: "careful",
          title: "Reading, the careful way",
          about: "The same list, one line at a time.",
          tries: ["Add a line `1100.0  -999`. Does the program notice? Add a test that leaves out impossible values.", "Write `1,21` in place of `1.21` in the file. What happens?"],
        },
        {
          name: "words",
          title: "Finding words in a line",
          about: "The program looks for the Curie temperature in four lines of notes.",
          tries: ["Write `T_c: 1043` in a line. Teach the program to accept a colon too.", "Take away `lower`. Which line is lost?"],
        },
        {
          name: "neighbours",
          title: "A crystal from a file",
          about: "Two atoms of FeRh, repeated in all directions. The program counts the nearest neighbours of the first one.",
          data: { "crystal.txt": `FeRh, two atoms in a cube
2.99
2
Fe  0.0  0.0  0.0
Rh  0.5  0.5  0.5` },
          tries: ["Make the second atom Fe as well. What crystal is this now?", "Move the second atom to `0.5 0.5 0.0`. Say the number of neighbours before you run it."],
        },
        {
          name: "settings",
          title: "Settings with names",
          about: "The settings are in a namelist, in a file of their own.",
          data: { "run.txt": `&run
  t_curie = 627.0      ! nickel
  t_first = 100.0
  t_last  = 600.0
  points  = 6
/` },
          tries: ["Leave out two of the lines in the file. Which values does the program use?", "Misspell a name and read the message."],
        },
        {
          name: "big",
          title: "A million numbers",
          about: "The same numbers as text and as bits.",
          tries: ["How large would the files be for ten million numbers? Work it out before you try.", "Write the text with `es12.4`. What do you save, and what do you lose?"],
        },
        {
          name: "twice",
          title: "Once to count, once to keep",
          about: "The list of the magnet again (`measured.txt`, made above). The program reads it, goes back with `rewind`, and reads it again.",
          tries: ["Take out the line with `rewind`. What does the program say now?", "Let the subroutine report the lines that it leaves out, but only once."],
        },
        {
          name: "snapshots",
          title: "Direct access: a thousand snapshots",
          about: "A spin wave runs along 64 atoms. Every snapshot is one record, with a number.",
          tries: ["Which other snapshots must agree with number 730? Read one and see.", "Write record 2000 without the ones between. How large is the file now?"],
        },
        {
          name: "movie",
          title: "Stream access: a file that describes itself",
          about: "First a header, then the same snapshots. The reader jumps to any number in the file.",
          plot: `
import numpy as np
head = np.fromfile("movie.dat", dtype="i4", count=2)
s = np.fromfile("movie.dat", dtype="f8", offset=16).reshape(head[1], head[0])
plt.imshow(s[:200], origin="lower", aspect="auto", cmap="RdBu", extent=[1, 64, 0, 2])
plt.xlabel("atom"); plt.ylabel("time (ps)"); plt.colorbar(label="spin component")`,
          tries: ["Add 1 to the position of snapshot 730. What comes out, and is there an error?", "Follow atom 13 in place of atom 5. How far is it behind?"],
        },
      ],
    },
    9: {
      programs: [
        {
          name: "grow",
          title: "A list that grows",
          about: "Fifty thousand numbers, collected in two ways. The first takes a few seconds.",
          tries: ["Take 25,000 numbers. Which time is halved, and which falls to a quarter?", "Make the list longer by 1000 in place of doubling it. How often is it moved?"],
        },
        {
          name: "curves",
          files: ["sample_data", "curves"],
          title: "A sample with its own curve",
          about: "A type with allocatable lists, in a module. An assignment copies everything.",
          tries: ["Make a third sample, nickel, with 5 readings.", "Give a sample whose curve never falls to one half. What does the function answer?"],
        },
        {
          name: "chain_run",
          files: ["spin_chain", "chain_run"],
          title: "A magnet at a temperature",
          about: "A ring of 1000 spins, shaken by heat. The last column is the exact result.",
          tries: ["In `sweep`, write `i = k`, so that the spins are visited in order. What happens to the energies?", "Add a temperature of 0.5. Is the result still good? Take more sweeps.", "Print `c%turned` for each temperature."],
        },
        {
          name: "second_name",
          title: "A second name",
          about: "One pointer and two temperatures. Watch which number changes.",
          tries: ["Repair the last step so that `p` lies on iron again, and nickel keeps its value.", "Print `associated(p, iron)` after every step."],
        },
        {
          name: "fibonacci_list",
          title: "Fibonacci without an array",
          about: "Every number gets a box when it is needed, and an arrow to the number before it.",
          tries: ["Go up to 1,000,000. What must you change, apart from the limit?", "Add up all even numbers of the list by walking along it.", "Leave out the line `new%before => last`. What happens, and why?"],
        },
        {
          name: "shared",
          title: "A thousand atoms, two descriptions",
          about: "Each atom points to the description of its kind. One line changes five hundred atoms.",
          tries: ["Turn every tenth rhodium atom into iron. Say the new moment first.", "Copy an atom with `crystal(4) = crystal(1)`. What is atom 4 now?"],
        },
        {
          name: "swap",
          title: "Names move, numbers stay",
          about: "Forty steps of heat along five million points, once with copying and once with pointers.",
          tries: ["Take away `keep`, and write only `now => next` and `next => now`. What goes wrong?", "Take 50,000 points and 4000 steps. Is the gain the same?"],
        },
        {
          name: "choose_law",
          files: ["pair_laws", "choose_law"],
          title: "A law chosen while the program runs",
          about: "A pointer to a function. Two atoms attract each other by the law that you name.",
          typed: "morse",
          tries: ["Type `lennard`, and then a name that the program does not know.", "Add a third law, a spring: `50 * (r - 1)**2 - 1`."],
        },
        {
          name: "views",
          title: "A window on a table",
          about: "The diagonal and a block of a matrix, as pointers.",
          tries: ["Add a pointer to the line just above the diagonal, and set it to 1.", "Set `line = 0.0_wp` at the end. What is left of the table?"],
        },
        {
          name: "take_out",
          title: "A thousand atoms leave the chain",
          about: "With an array, half a million others must move up each time. With arrows, nothing moves.",
          tries: ["Take the atoms out near the end of the chain. Which of the two times changes, and why?", "Now count how long it takes to walk from the first atom to number 500,000."],
        },
        {
          name: "ring",
          title: "Atoms that hang together",
          about: "Each atom holds an arrow to the next. Taking one out means moving one arrow.",
          tries: ["Take out atom 1 as well. Where must the walk start now?", "Let the ring have 12 atoms. What must be done about the names?"],
        },
      ],
    },
    10: {
      programs: [
        {
          name: "chain_crash",
          title: "A program that stops",
          about: "One step too far in a row of spins. Read the report: first the message, then the first line that names your own file. The program is *meant* to stop.",
          tries: ["Repair the loop. The energy must be 1.", "In the last cell, take out `$FLAGS`. Does the faulty program still stop?"],
        },
        {
          name: "four_atoms",
          title: "Where was the NaN born?",
          about: "Four atoms that touch each other. The energy should be -6.",
          tries: ["Write `-g -ffpe-trap=invalid,zero,overflow` behind `$FLAGS`, and run it again. Which line does the report name?", "Repair the program. Does it give -6 now?"],
        },
        {
          name: "copper_wrong",
          title: "Nine neighbours in place of twelve",
          about: "The crystal of copper, with a fault of one word. Hunt for it before you read the solution in the notes.",
          tries: ["Print the number of neighbours of atom 1 and of atom 85.", "Print the distance from atom 1 to atom 14, and work it out by hand too.", "Set `cells = 8`. Is the average nearer to 12 now? Why?"],
        },
        {
          name: "check_crystal",
          files: ["crystal", "check_crystal"],
          title: "Tests that stay",
          about: "The repaired procedures as a module, and what we know about crystals as a program.",
          tries: ["Put `int` back in place of `nint` in the module. How many tests notice it?", "Make another fault of your own. Is there a test that sees it? If not, write one.", "Add a test: the distance from p to q must be the same as from q to p."],
        },
        {
          name: "where_time",
          files: ["crystal", "rooms", "where_time"],
          title: "Where does the time go?",
          about: "All pairs against near ones only. It takes about ten seconds.",
          tries: ["Write `-O2` in place of `$FLAGS`. What do you gain?", "Say how long each way will take for 20 cubes along an edge. Then add 20 to `sizes`."],
        },
        {
          name: "ring_states",
          title: "Four faults in a ring",
          about: "The program of the lab below. It stops with an error, and that is only the first fault. The exact energy of each spin is -0.46287.",
          code: {
            ring_states: `program ring_states
  use, intrinsic :: iso_fortran_env, only: wp => real64
  implicit none
  integer, parameter :: n = 10
  real(wp), parameter :: t = 2.0_wp              ! temperature, in units of J/k_B
  integer :: s(n), state, i, e
  real(wp) :: weight, total, mean

  mean = 0.0_wp
  do state = 0, 2**n
    do i = 1, n
      s(i) = 2 * mod(state / 2**i, 2) - 1        ! the binary digits of state: up or down
    end do
    e = 0
    do i = 1, n
      e = e - s(i) * s(i+1)                      ! the ring: the last one meets the first
    end do
    weight = exp(-e / t)
    total = total + weight
    mean = mean + e * weight
  end do
  write (*, '(a, f9.5)') "Energy of each spin: ", mean / total / n
end program ring_states`,
          },
          tries: ["Repair one fault at a time, and write down how you found it.", "Print the sum of all magnetisations. What must it be?"],
        },
      ],
    },
  },
};
