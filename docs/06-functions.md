# Functions

> Simplicity is prerequisite for reliability.
> -- Edsger W. Dijkstra

Functions are pervasive in Wyzer code. You have already seen one of the most important functions in the language: the `main` function, which is the entry point of many programs. You have also seen the `fn` keyword, which allows you to declare new functions.

Wyzer code uses *snake case* as the conventional style for function and variable names, in which all letters are lowercase and underscores separate words. Here is a program that contains an example function definition:

```wyzer
use std.io;

fn main() {
    io.println("Hello, world!");

    another_function();
}

fn another_function() {
    io.println("Another function.");
}
```

We define a function in Wyzer by entering `fn` followed by a function name and a set of parentheses. The curly brackets tell the compiler where the function body begins and ends. We can call any function we have defined by entering its name followed by a set of parentheses. Because `another_function` is defined in the program, it can be called from inside the `main` function.
^note: Wyzer does not care whether you define `another_function` before or after `main`, as long as it is defined somewhere in scope.

---

## Parameters

We can define functions to have *parameters*, which are special variables that are part of a function's signature. When a function has parameters, you can provide it with concrete values for those parameters. Technically, the concrete values are called *arguments*, although in casual conversation people tend to use the words *parameter* and *argument* interchangeably.

In this version of `another_function`, we add a parameter:

```wyzer
use std.io;

fn main() {
    another_function(5);
}

fn another_function(x: Int) {
    io.println("The value of x is:", x);
}
```

Try running this program; you should get the following output:

```text
The value of x is: 5
```

The declaration of `another_function` has one parameter named `x`, and its type is specified as `Int`. When we pass `5` in to `another_function`, `io.println` receives `5` and prints `The value of x is: 5`.

In function signatures, you *must* declare the type of each parameter. This is a deliberate decision in Wyzer's design: requiring type annotations in function definitions means the compiler almost never needs you to use them elsewhere in the code to figure out what type you mean. It also ensures that anyone reading a function signature immediately knows what inputs it expects without having to read its body.

If you leave off `: Int` and write `fn another_function(x)` instead, the parser rejects it immediately:

```text
error[ERR0002 (syntax)]: expected ':', found ')'
```

Similarly, passing a mismatched type or missing an argument when calling a function (such as `another_function()` or `print_labeled_measurement(5)`) will fail at runtime with `ERR0401 (runtime)`.

When defining multiple parameters, separate the parameter declarations with commas, like this:

```wyzer
use std.io;

fn main() {
    print_labeled_measurement(5, 'h');
}

fn print_labeled_measurement(value: Int, unit_label: Char) {
    io.println("The measurement is:", value, unit_label);
}
```

This example creates a function named `print_labeled_measurement` with two parameters. The first parameter is named `value` and is an `Int`. The second is named `unit_label` and is a `Char`. The function then prints text containing both `value` and `unit_label`:

```text
The measurement is: 5 h
```

---

## Statements and Expressions

Function bodies are made up of a series of statements optionally ending in an expression. Because Wyzer is an expression-based language in its function return positions, understanding the difference between *statements* and *expressions* is important.

- **Statements** are instructions that perform some action and do not return a value.
- **Expressions** evaluate to a resultant value.

Creating a variable and assigning a value to it with the `const` or `var` keyword is a statement. In the following example, `const y = 6;` is a statement:

```wyzer
fn main() {
    const y = 6;
}
```

Function definitions are also statements; the entire preceding example is a statement in itself. Because statements do not return values, you cannot assign a `const` statement to another variable.

Expressions, on the other hand, evaluate to a value. Consider a math operation such as `5 + 6`, which is an expression that evaluates to `11`. Expressions can be part of statements: in `const y = 6;`, the `6` is an expression that evaluates to the value `6`. Calling a function is also an expression.

Notice that expressions do not include ending semicolons. If you add a semicolon to the end of an expression, you turn it into a statement, and it will not return a value. Keep this in mind as you explore function return values next.

---

## Functions with Return Values

Functions can return values to the code that calls them. We don't name return values, but we must declare their type after an arrow `->`. In Wyzer, the return value of the function is synonymous with the value of the final expression in the block of the body of a function. You can return early from a function by using the `return` keyword and specifying a value, but most functions return the last expression implicitly.

Here is an example of a function that returns a value:

```wyzer
use std.io;

fn five() -> Int {
    5
}

fn main() {
    const x = five();
    io.println("The value of x is:", x);
}
```

There are no function calls or even `const` statements in the `five` function, just the number `5` by itself. That is a perfectly valid function in Wyzer. Notice that the function's return type is specified too, as `-> Int`. Running this code prints:

```text
The value of x is: 5
```

The `5` in `five` is the function's return value, which is why the return type is `Int`. Notice two things: first, `const x = five();` shows that we are using the return value of a function to initialize a variable; second, the `five` function has no parameters and defines the type of the return value, and its body is a lonely `5` with no semicolon because it is an expression whose value we want to return.

Let's look at another example:

```wyzer
use std.io;

fn main() {
    const x = plus_one(5);
    io.println("The value of x is:", x);
}

fn plus_one(x: Int) -> Int {
    x + 1
}
```

Running this code will print `The value of x is: 6` and the expression `x + 1` evaluates to `6`, and because there is no semicolon at the end of the line, that value is returned from `plus_one`.

^note: Use `return` whenever you want to exit a function early before reaching the final line.

If you forget `-> Int` when callers expect a result back, the function signature no longer communicates that it returns a value. Always include `-> ReturnType` whenever a function produces a value for its caller.
