/**
 * Three unique implementations of sum_to_n function
 * Each function calculates the summation from 1 to n
 */

/**
 * Implementation A: Iterative approach using a for loop
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 * 
 * Straight forward approach, easy to understand and debug. Don't require mathematical knowledge.
 */
function sum_to_n_a(n: number): number {
    let sum = 0;
    for (let i = 1; i <= n; i++) {
        sum += i;
    }
    return sum;
}

/**
 * Implementation B: Mathematical formula 
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 * 
 * Most efficient approach using the mathematical formula:
 * sum = n * (n + 1) / 2
 */
function sum_to_n_b(n: number): number {
    return (n * (n + 1)) / 2;
}

/**
 * Implementation C: Recursive approach
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 * 
 * This approach uses recursion but is less efficient than the iterative version
 * due to function call overhead and stack space usage.
 * Throwing this implementation on the table just to show the recursive approach.
 */
function sum_to_n_c(n: number): number {
    if (n <= 0) {
        return 0;
    }
    return n + sum_to_n_c(n - 1);
}

// Test cases
console.log("Testing all implementations:");
console.log("sum_to_n_a(5):", sum_to_n_a(5)); // Expected: 15
console.log("sum_to_n_b(5):", sum_to_n_b(5)); // Expected: 15
console.log("sum_to_n_c(5):", sum_to_n_c(5)); // Expected: 15

console.log("sum_to_n_a(10):", sum_to_n_a(10)); // Expected: 55
console.log("sum_to_n_b(10):", sum_to_n_b(10)); // Expected: 55
console.log("sum_to_n_c(10):", sum_to_n_c(10)); // Expected: 55

console.log("sum_to_n_a(1):", sum_to_n_a(1)); // Expected: 1
console.log("sum_to_n_b(1):", sum_to_n_b(1)); // Expected: 1
console.log("sum_to_n_c(1):", sum_to_n_c(1)); // Expected: 1