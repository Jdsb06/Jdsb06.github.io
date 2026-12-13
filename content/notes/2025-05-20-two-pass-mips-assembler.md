Assembly language programming is a fundamental skill for understanding how computers work at a low level. In this post, we'll explore the process of building a two-pass MIPS assembler, which is a crucial component in the compilation pipeline.

## What is a Two-Pass Assembler?

A two-pass assembler processes the source code twice to handle forward references and generate the final machine code. Here's how it works:

### First Pass

- Reads the source code and builds a symbol table
- Assigns memory addresses to labels
- Identifies all symbols and their values

### Second Pass

- Generates the actual machine code
- Resolves all symbol references
- Creates the final binary output

## Key Components

Let's look at the main components of our MIPS assembler:

```python
class MIPSAssembler:
    def __init__(self):
        self.symbol_table = {}
        self.current_address = 0
        self.instructions = []

    def first_pass(self, source_code):
        for line in source_code:
            if self.is_label(line):
                self.symbol_table[line.strip(':')] = self.current_address
            self.current_address += 4  # MIPS instructions are 4 bytes

    def second_pass(self, source_code):
        for line in source_code:
            if not self.is_label(line):
                instruction = self.parse_instruction(line)
                self.instructions.append(instruction)
```

## Handling Different Instruction Types

MIPS instructions can be categorized into three types:

1. R-type instructions (register operations)
2. I-type instructions (immediate operations)
3. J-type instructions (jump operations)

Here's how we handle each type:

```python
def parse_instruction(self, line):
    parts = line.split()
    opcode = parts[0]

    if opcode in R_TYPE_INSTRUCTIONS:
        return self.parse_r_type(parts)
    elif opcode in I_TYPE_INSTRUCTIONS:
        return self.parse_i_type(parts)
    elif opcode in J_TYPE_INSTRUCTIONS:
        return self.parse_j_type(parts)
```

## Symbol Resolution

One of the most challenging aspects is handling symbol resolution, especially for forward references:

```python
def resolve_symbol(self, symbol):
    if symbol in self.symbol_table:
        return self.symbol_table[symbol]
    else:
        raise AssemblerError(f"Undefined symbol: {symbol}")
```

## Testing and Validation

It's crucial to test the assembler with various test cases:

```python
def test_assembler():
    assembler = MIPSAssembler()
    source_code = [
        "start:",
        "    add $t0, $t1, $t2",
        "    beq $t0, $zero, start",
        "    j end",
        "end:"
    ]

    assembler.first_pass(source_code)
    assembler.second_pass(source_code)
    assert len(assembler.instructions) == 3
```

## Conclusion

Building a MIPS assembler is a great way to understand:

- Assembly language processing
- Symbol table management
- Binary code generation
- Compiler design principles

The complete implementation includes many more features like:

- Error handling
- Pseudo-instruction support
- Relocation information
- Debug information generation

Would you like to see more specific parts of the implementation or learn about any particular aspect in more detail?
