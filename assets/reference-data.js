// Data for reference.html. Examples use NASM syntax and are assembled in CI.
(() => {
    const role = (saved, use, ...tags) => ({ saved, use, tags });
    const only64 = role(null, 'Not available in 32-bit code.');

    // name32 is the label shown when the 32-bit convention is selected.
    const register = (name, name32, aliases, summary, x86, sysv, win64) =>
        ({ name, name32, aliases, summary, roles: { x86, sysv, win64 } });

    const extended = (n) => [`r${n}d`, `r${n}w`, `r${n}b`];
    const preserved = () => role('callee', 'A function that changes it must restore it before returning.');

    const registers = [
        register('RAX', 'EAX', ['eax', 'ax', 'al', 'ah'], 'Accumulator. Carries integer and pointer return values.',
            role('caller', 'Return value.', 'return'),
            role('caller', 'Return value. In variadic calls, AL holds the number of vector registers used.', 'return'),
            role('caller', 'Return value.', 'return')),
        register('RBX', 'EBX', ['ebx', 'bx', 'bl', 'bh'], 'General-purpose register that survives function calls.',
            preserved(), preserved(), preserved()),
        register('RCX', 'ECX', ['ecx', 'cx', 'cl', 'ch'], 'Counter register, used for shifts, loops and arguments.',
            role('caller', 'First argument in fastcall. Holds "this" in MSVC thiscall.', 'argument'),
            role('caller', 'Fourth integer argument. SYSCALL overwrites it.', 'argument'),
            role('caller', 'First integer argument.', 'argument')),
        register('RDX', 'EDX', ['edx', 'dx', 'dl', 'dh'], 'Data register, paired with RAX for wide results.',
            role('caller', 'Second argument in fastcall. High half of a 64-bit return value (EDX:EAX).', 'argument', 'return'),
            role('caller', 'Third integer argument. Second return register (RDX:RAX).', 'argument', 'return'),
            role('caller', 'Second integer argument.', 'argument')),
        register('RSI', 'ESI', ['esi', 'si', 'sil'], 'Source index in string instructions.',
            preserved(),
            role('caller', 'Second integer argument.', 'argument'),
            preserved()),
        register('RDI', 'EDI', ['edi', 'di', 'dil'], 'Destination index in string instructions.',
            preserved(),
            role('caller', 'First integer argument.', 'argument'),
            preserved()),
        register('RBP', 'EBP', ['ebp', 'bp', 'bpl'], 'Base pointer. Often marks the start of the stack frame.',
            role('callee', 'Frame pointer: arguments at [ebp+8] and up, locals below.'),
            role('callee', 'Optional frame pointer. Restore it if you change it.'),
            role('callee', 'Optional frame pointer. Restore it if you change it.')),
        register('RSP', 'ESP', ['esp', 'sp', 'spl'], 'Stack pointer. The stack grows toward lower addresses.',
            role('callee', 'Points at the return address on function entry.'),
            role('callee', 'A multiple of 16 at each CALL. The 128 bytes below it are the red zone.'),
            role('callee', 'A multiple of 16 at each CALL, with 32 bytes of shadow space reserved.')),
        register('R8', null, extended(8), 'Added in x64.', only64,
            role('caller', 'Fifth integer argument.', 'argument'),
            role('caller', 'Third integer argument.', 'argument')),
        register('R9', null, extended(9), 'Added in x64.', only64,
            role('caller', 'Sixth integer argument.', 'argument'),
            role('caller', 'Fourth integer argument.', 'argument')),
        register('R10', null, extended(10), 'Added in x64. Scratch register.', only64,
            role('caller', 'Scratch. Linux system calls take their fourth argument here.'),
            role('caller', 'Scratch.')),
        register('R11', null, extended(11), 'Added in x64. Scratch register.', only64,
            role('caller', 'Scratch. SYSCALL overwrites it with RFLAGS.'),
            role('caller', 'Scratch.')),
        ...[12, 13, 14, 15].map((n) => register(`R${n}`, null, extended(n),
            'Added in x64. Survives function calls.', only64, preserved(), preserved())),
        register('RIP', 'EIP', ['eip', 'ip'], 'Instruction pointer: the address of the next instruction.',
            role('none', 'Changed by CALL, RET and jumps. It cannot be written with MOV.'),
            role('none', 'Changed by CALL, RET and jumps. Also a base for RIP-relative addressing.'),
            role('none', 'Changed by CALL, RET and jumps. Also a base for RIP-relative addressing.')),
    ];

    const instruction = (name, group, bits, syntax, summary, flags, example, extra = {}) =>
        ({ name, group, bits, syntax, summary, flags, example, aliases: [], ...extra });

    const instructions = [
        instruction('PUSH', 'stack', 64, 'push source',
            'Subtracts the operand size from the stack pointer, then stores the value there.', 'None',
            `push rbp             ; RSP -= 8, then store RBP at [RSP]
push qword 42        ; Push a constant`, { lesson: 'function-calls' }),
        instruction('POP', 'stack', 64, 'pop destination',
            'Loads the value at the top of the stack, then adds the operand size to the stack pointer.', 'None',
            `pop rax              ; Load [RSP] into RAX, then RSP += 8
pop rbp`, { lesson: 'local-variables' }),
        instruction('ENTER', 'stack', 64, 'enter bytes, 0',
            'Builds a stack frame in one instruction. Compilers usually emit PUSH, MOV and SUB, which run faster.', 'None',
            `enter 16, 0          ; Same as push rbp, mov rbp rsp, sub rsp 16
leave
ret`),
        instruction('LEAVE', 'stack', 64, 'leave',
            'Tears down a stack frame: copies the base pointer to the stack pointer, then pops the base pointer.', 'None',
            `push rbp
mov rbp, rsp
sub rsp, 32          ; Locals
leave                ; Same as mov rsp rbp, then pop rbp
ret`, { lesson: 'local-variables' }),
        instruction('CALL', 'control', 64, 'call target',
            'Pushes the address of the next instruction, then jumps to the target.', 'None',
            `sub rsp, 8           ; Align RSP to 16 bytes
call square          ; Push the return address, jump to square
add rsp, 8
ret

square:
    mov rax, rdi
    imul rax, rdi
    ret`, { lesson: 'return-address' }),
        instruction('RET', 'control', 32, 'ret [bytes]',
            'Pops the return address and jumps to it. With a number, also removes that many bytes of arguments.', 'None',
            `sum_stdcall:
    mov eax, [esp+4]
    add eax, [esp+8]
    ret 8            ; Return, then drop 8 bytes of arguments`, { lesson: 'cleanup', aliases: ['retn'] }),
        instruction('JMP', 'control', 64, 'jmp target',
            'Jumps without saving a return address.', 'None',
            `    jmp done
    mov eax, 1       ; Skipped
done:
    ret`),
        instruction('Jcc', 'control', 64, 'je, jne, jl, jg, ... target',
            'Jumps only if the flags match the condition. JL and JG compare signed values, JB and JA unsigned.', 'None',
            `    xor eax, eax
    mov ecx, 5
next:
    add eax, ecx
    dec ecx
    jnz next         ; Repeat while ECX is not zero
    ret`, { aliases: ['je', 'jne', 'jz', 'jnz', 'jl', 'jle', 'jg', 'jge', 'jb', 'jbe', 'ja', 'jae'] }),
        instruction('SYSCALL', 'control', 64, 'syscall',
            'Enters the operating system kernel. Overwrites RCX and R11. Call numbers depend on the OS.', 'Masked by the kernel (old value kept in R11)',
            `mov eax, 60          ; Linux system call number for exit
xor edi, edi         ; Status 0
syscall`),
        instruction('MOV', 'data', 64, 'mov destination, source',
            'Copies a value between registers, memory and constants. It cannot copy memory to memory.', 'None',
            `mov eax, 5           ; Writing EAX clears the top half of RAX
mov rbx, rax         ; Register to register
mov [rbp-8], rbx     ; Register to memory
mov cl, [rbp-8]      ; One byte from memory`),
        instruction('MOVZX', 'data', 64, 'movzx destination, source',
            'Copies a smaller value into a larger register and fills the upper bits with zeros.', 'None',
            `movzx eax, byte [rdi]     ; Unsigned byte to 32 bits
movzx ecx, word [rdi+2]   ; Unsigned word to 32 bits`),
        instruction('MOVSX', 'data', 64, 'movsx destination, source',
            'Copies a smaller value into a larger register and extends the sign bit. MOVSXD widens 32 bits to 64.', 'None',
            `movsx eax, byte [rdi]     ; Signed byte to 32 bits
movsxd rax, esi           ; Signed 32 bits to 64`, { aliases: ['movsxd'] }),
        instruction('LEA', 'data', 64, 'lea register, [address]',
            'Computes an address and stores the address itself, without reading memory.', 'None',
            `lea rax, [rbx+rcx*4+8]    ; Arithmetic only, no memory access
lea rdi, [rel message]    ; Address of a label
ret
message: db "hi", 0`),
        instruction('XCHG', 'data', 64, 'xchg first, second',
            'Swaps two operands. With a memory operand it is locked automatically, which is slow.', 'None',
            `xchg rax, rbx        ; Swap two registers`),
        instruction('ADD', 'math', 64, 'add destination, source',
            'Adds the source to the destination.', 'OF, SF, ZF, AF, PF, CF',
            `add eax, ecx         ; EAX = EAX + ECX
add rsp, 16          ; Remove 16 bytes from the stack`, { lesson: 'cleanup' }),
        instruction('SUB', 'math', 64, 'sub destination, source',
            'Subtracts the source from the destination.', 'OF, SF, ZF, AF, PF, CF',
            `sub rsp, 32          ; Reserve 32 bytes on the stack
sub eax, 1`, { lesson: 'local-variables' }),
        instruction('INC', 'math', 64, 'inc destination, dec destination',
            'Adds 1. DEC subtracts 1. Neither one changes the carry flag.', 'OF, SF, ZF, AF, PF',
            `inc eax
dec rcx`, { aliases: ['dec'] }),
        instruction('IMUL', 'math', 64, 'imul destination, source [, constant]',
            'Signed multiply. The two and three operand forms keep only the low half of the result.', 'CF, OF (others undefined)',
            `imul eax, ecx        ; EAX = EAX * ECX
imul rax, rdi, 10    ; RAX = RDI * 10`),
        instruction('AND', 'math', 64, 'and destination, source',
            'Bitwise AND. Often used to clear bits or to align a value.', 'SF, ZF, PF (CF and OF cleared)',
            `and rsp, -16         ; Round RSP down to a multiple of 16
and eax, 0xFF        ; Keep the low byte`),
        instruction('XOR', 'math', 64, 'xor destination, source',
            'Bitwise exclusive OR. XOR of a register with itself is the usual way to set it to zero.', 'SF, ZF, PF (CF and OF cleared)',
            `xor eax, eax         ; Zero all of RAX`),
        instruction('CMP', 'math', 64, 'cmp first, second',
            'Subtracts the second operand from the first, sets the flags and discards the result.', 'OF, SF, ZF, AF, PF, CF',
            `    cmp edi, 10
    jge big          ; Signed: jump if EDI >= 10
    xor eax, eax
    ret
big:
    mov eax, 1
    ret`),
        instruction('TEST', 'math', 64, 'test first, second',
            'ANDs the operands, sets the flags and discards the result.', 'SF, ZF, PF (CF and OF cleared)',
            `    test rax, rax    ; Is RAX zero?
    jz is_zero
    ret
is_zero:
    ret`),
    ];

    window.X86_REFERENCE = {
        conventions: { x86: 'x86 (32-bit)', sysv: 'System V x64', win64: 'Microsoft x64' },
        groups: { stack: 'Stack', control: 'Control flow', data: 'Data movement', math: 'Arithmetic and logic' },
        registers,
        instructions,
    };
})();
