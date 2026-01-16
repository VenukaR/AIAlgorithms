"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Zap, Settings, Info } from 'lucide-react';

const GRID_ROWS = 25;
const GRID_COLS = 50;
const CELL_SIZE = 24;

const CELL_TYPES = {
  EMPTY: 'empty',
  WALL: 'wall',
  START: 'start',
  END: 'end',
  VISITED: 'visited',
  PATH: 'path',
  CURRENT: 'current'
} as const;

const ALGORITHMS = {
  ASTAR: 'A* Search',
  DIJKSTRA: 'Dijkstra',
  BFS: 'Breadth-First Search',
  DFS: 'Depth-First Search',
  GREEDY: 'Greedy Best-First'
} as const;

type CellType = typeof CELL_TYPES[keyof typeof CELL_TYPES];
type AlgorithmType = keyof typeof ALGORITHMS;

interface Cell {
  row: number;
  col: number;
  type: CellType;
  distance: number;
  heuristic: number;
  previous: Cell | null;
  visited: boolean;
}

interface Position {
  row: number;
  col: number;
}

interface Stats {
  visited: number;
  pathLength: number;
  time: number;
}

interface AlgorithmResult {
  found: boolean;
  path?: Cell[];
  visitedCount: number;
}

const PathfindingVisualizer = () => {
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [startPos, setStartPos] = useState<Position>({ row: 12, col: 10 });
  const [endPos, setEndPos] = useState<Position>({ row: 12, col: 40 });
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [drawMode, setDrawMode] = useState<'wall' | 'erase' | 'start' | 'end'>('wall');
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('ASTAR');
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [stats, setStats] = useState<Stats>({ visited: 0, pathLength: 0, time: 0 });
  const [showInfo, setShowInfo] = useState(false);
  const animationRef = useRef<number | null>(null);

  // Initialize grid
  useEffect(() => {
    initializeGrid();
  }, []);

  const initializeGrid = () => {
    const newGrid: Cell[][] = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      const currentRow: Cell[] = [];
      for (let col = 0; col < GRID_COLS; col++) {
        currentRow.push({
          row,
          col,
          type: CELL_TYPES.EMPTY,
          distance: Infinity,
          heuristic: 0,
          previous: null,
          visited: false
        });
      }
      newGrid.push(currentRow);
    }
    newGrid[startPos.row][startPos.col].type = CELL_TYPES.START;
    newGrid[endPos.row][endPos.col].type = CELL_TYPES.END;
    setGrid(newGrid);
    setStats({ visited: 0, pathLength: 0, time: 0 });
  };

  const getCellClassName = (cell: Cell) => {
    const baseClass = "border border-gray-700 transition-colors duration-200";
    switch (cell.type) {
      case CELL_TYPES.START:
        return `${baseClass} bg-green-500`;
      case CELL_TYPES.END:
        return `${baseClass} bg-red-500`;
      case CELL_TYPES.WALL:
        return `${baseClass} bg-gray-800`;
      case CELL_TYPES.VISITED:
        return `${baseClass} bg-blue-400`;
      case CELL_TYPES.CURRENT:
        return `${baseClass} bg-yellow-400`;
      case CELL_TYPES.PATH:
        return `${baseClass} bg-purple-500`;
      default:
        return `${baseClass} bg-gray-900 hover:bg-gray-800`;
    }
  };

  const handleMouseDown = (row: number, col: number) => {
    if (isRunning) return;
    setIsMouseDown(true);
    handleCellClick(row, col);
  };

  const handleMouseEnter = (row: number, col: number) => {
    if (!isMouseDown || isRunning) return;
    handleCellClick(row, col);
  };

  const handleCellClick = (row: number, col: number) => {
    const newGrid = [...grid];
    const cell = newGrid[row][col];

    if (drawMode === 'start') {
      if (cell.type !== CELL_TYPES.END) {
        newGrid[startPos.row][startPos.col].type = CELL_TYPES.EMPTY;
        cell.type = CELL_TYPES.START;
        setStartPos({ row, col });
      }
    } else if (drawMode === 'end') {
      if (cell.type !== CELL_TYPES.START) {
        newGrid[endPos.row][endPos.col].type = CELL_TYPES.EMPTY;
        cell.type = CELL_TYPES.END;
        setEndPos({ row, col });
      }
    } else if (drawMode === 'wall') {
      if (cell.type !== CELL_TYPES.START && cell.type !== CELL_TYPES.END) {
        cell.type = cell.type === CELL_TYPES.WALL ? CELL_TYPES.EMPTY : CELL_TYPES.WALL;
      }
    } else if (drawMode === 'erase') {
      if (cell.type !== CELL_TYPES.START && cell.type !== CELL_TYPES.END) {
        cell.type = CELL_TYPES.EMPTY;
      }
    }

    setGrid(newGrid);
  };

  const getNeighbors = (grid: Cell[][], node: Cell): Cell[] => {
    const neighbors: Cell[] = [];
    const { row, col } = node;
    const directions = [
      [-1, 0], [1, 0], [0, -1], [0, 1]
    ];

    for (const [dr, dc] of directions) {
      const newRow = row + dr;
      const newCol = col + dc;
      if (
        newRow >= 0 && newRow < GRID_ROWS &&
        newCol >= 0 && newCol < GRID_COLS &&
        grid[newRow][newCol].type !== CELL_TYPES.WALL
      ) {
        neighbors.push(grid[newRow][newCol]);
      }
    }
    return neighbors;
  };

  const heuristic = (node1: Cell, node2: Cell): number => {
    return Math.abs(node1.row - node2.row) + Math.abs(node1.col - node2.col);
  };

  const reconstructPath = (endNode: Cell): Cell[] => {
    const path: Cell[] = [];
    let current: Cell | null = endNode;
    while (current !== null) {
      path.unshift(current);
      current = current.previous;
    }
    return path;
  };

  const visualizeAlgorithm = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    setIsPaused(false);
    const startTime = Date.now();
    
    // Reset grid
    const newGrid: Cell[][] = grid.map(row => 
      row.map(cell => ({
        ...cell,
        distance: Infinity,
        heuristic: 0,
        previous: null,
        visited: false,
        type: cell.type === CELL_TYPES.VISITED || cell.type === CELL_TYPES.PATH || cell.type === CELL_TYPES.CURRENT
          ? CELL_TYPES.EMPTY : cell.type
      }))
    );
    setGrid(newGrid);

    const startNode = newGrid[startPos.row][startPos.col];
    const endNode = newGrid[endPos.row][endPos.col];
    startNode.distance = 0;
    startNode.heuristic = heuristic(startNode, endNode);

    let result: AlgorithmResult | undefined;
    switch (algorithm) {
      case 'ASTAR':
        result = await astar(newGrid, startNode, endNode);
        break;
      case 'DIJKSTRA':
        result = await dijkstra(newGrid, startNode, endNode);
        break;
      case 'BFS':
        result = await bfs(newGrid, startNode, endNode);
        break;
      case 'DFS':
        result = await dfs(newGrid, startNode, endNode);
        break;
      case 'GREEDY':
        result = await greedy(newGrid, startNode, endNode);
        break;
    }

    const endTime = Date.now();
    
    if (result?.found && result.path) {
      await animatePath(result.path);
      setStats({
        visited: result.visitedCount,
        pathLength: result.path.length - 1,
        time: endTime - startTime
      });
    } else if (result) {
      setStats({
        visited: result.visitedCount,
        pathLength: 0,
        time: endTime - startTime
      });
    }

    setIsRunning(false);
  };

  const astar = async (grid: Cell[][], start: Cell, end: Cell): Promise<AlgorithmResult> => {
    const openSet = [start];
    const visitedCount = { count: 0 };

    while (openSet.length > 0) {
      if (isPaused) {
        await new Promise<void>(resolve => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      openSet.sort((a, b) => (a.distance + a.heuristic) - (b.distance + b.heuristic));
      const current = openSet.shift()!;

      if (current.visited) continue;
      current.visited = true;
      visitedCount.count++;

      if (current.type !== CELL_TYPES.START && current.type !== CELL_TYPES.END) {
        current.type = CELL_TYPES.VISITED;
        setGrid([...grid]);
        await new Promise<void>(resolve => setTimeout(resolve, 101 - speed));
      }

      if (current === end) {
        return { found: true, path: reconstructPath(end), visitedCount: visitedCount.count };
      }

      const neighbors = getNeighbors(grid, current);
      for (const neighbor of neighbors) {
        if (neighbor.visited) continue;

        const tentativeDistance = current.distance + 1;
        if (tentativeDistance < neighbor.distance) {
          neighbor.distance = tentativeDistance;
          neighbor.heuristic = heuristic(neighbor, end);
          neighbor.previous = current;
          if (!openSet.includes(neighbor)) {
            openSet.push(neighbor);
          }
        }
      }
    }

    return { found: false, visitedCount: visitedCount.count };
  };

  const dijkstra = async (grid: Cell[][], start: Cell, end: Cell): Promise<AlgorithmResult> => {
    const unvisited = [start];
    const visitedCount = { count: 0 };

    while (unvisited.length > 0) {
      if (isPaused) {
        await new Promise<void>(resolve => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      unvisited.sort((a, b) => a.distance - b.distance);
      const current = unvisited.shift()!;

      if (current.visited) continue;
      current.visited = true;
      visitedCount.count++;

      if (current.type !== CELL_TYPES.START && current.type !== CELL_TYPES.END) {
        current.type = CELL_TYPES.VISITED;
        setGrid([...grid]);
        await new Promise<void>(resolve => setTimeout(resolve, 101 - speed));
      }

      if (current === end) {
        return { found: true, path: reconstructPath(end), visitedCount: visitedCount.count };
      }

      const neighbors = getNeighbors(grid, current);
      for (const neighbor of neighbors) {
        if (neighbor.visited) continue;

        const tentativeDistance = current.distance + 1;
        if (tentativeDistance < neighbor.distance) {
          neighbor.distance = tentativeDistance;
          neighbor.previous = current;
          if (!unvisited.includes(neighbor)) {
            unvisited.push(neighbor);
          }
        }
      }
    }

    return { found: false, visitedCount: visitedCount.count };
  };

  const bfs = async (grid: Cell[][], start: Cell, end: Cell): Promise<AlgorithmResult> => {
    const queue = [start];
    start.visited = true;
    const visitedCount = { count: 0 };

    while (queue.length > 0) {
      if (isPaused) {
        await new Promise<void>(resolve => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      const current = queue.shift()!;
      visitedCount.count++;

      if (current.type !== CELL_TYPES.START && current.type !== CELL_TYPES.END) {
        current.type = CELL_TYPES.VISITED;
        setGrid([...grid]);
        await new Promise<void>(resolve => setTimeout(resolve, 101 - speed));
      }

      if (current === end) {
        return { found: true, path: reconstructPath(end), visitedCount: visitedCount.count };
      }

      const neighbors = getNeighbors(grid, current);
      for (const neighbor of neighbors) {
        if (!neighbor.visited) {
          neighbor.visited = true;
          neighbor.previous = current;
          queue.push(neighbor);
        }
      }
    }

    return { found: false, visitedCount: visitedCount.count };
  };

  const dfs = async (grid: Cell[][], start: Cell, end: Cell): Promise<AlgorithmResult> => {
    const stack = [start];
    const visitedCount = { count: 0 };

    while (stack.length > 0) {
      if (isPaused) {
        await new Promise<void>(resolve => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      const current = stack.pop()!;

      if (current.visited) continue;
      current.visited = true;
      visitedCount.count++;

      if (current.type !== CELL_TYPES.START && current.type !== CELL_TYPES.END) {
        current.type = CELL_TYPES.VISITED;
        setGrid([...grid]);
        await new Promise<void>(resolve => setTimeout(resolve, 101 - speed));
      }

      if (current === end) {
        return { found: true, path: reconstructPath(end), visitedCount: visitedCount.count };
      }

      const neighbors = getNeighbors(grid, current);
      for (const neighbor of neighbors) {
        if (!neighbor.visited) {
          neighbor.previous = current;
          stack.push(neighbor);
        }
      }
    }

    return { found: false, visitedCount: visitedCount.count };
  };

  const greedy = async (grid: Cell[][], start: Cell, end: Cell): Promise<AlgorithmResult> => {
    const openSet = [start];
    const visitedCount = { count: 0 };

    while (openSet.length > 0) {
      if (isPaused) {
        await new Promise<void>(resolve => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      openSet.sort((a, b) => heuristic(a, end) - heuristic(b, end));
      const current = openSet.shift()!;

      if (current.visited) continue;
      current.visited = true;
      visitedCount.count++;

      if (current.type !== CELL_TYPES.START && current.type !== CELL_TYPES.END) {
        current.type = CELL_TYPES.VISITED;
        setGrid([...grid]);
        await new Promise<void>(resolve => setTimeout(resolve, 101 - speed));
      }

      if (current === end) {
        return { found: true, path: reconstructPath(end), visitedCount: visitedCount.count };
      }

      const neighbors = getNeighbors(grid, current);
      for (const neighbor of neighbors) {
        if (!neighbor.visited) {
          neighbor.previous = current;
          if (!openSet.includes(neighbor)) {
            openSet.push(neighbor);
          }
        }
      }
    }

    return { found: false, visitedCount: visitedCount.count };
  };

  const animatePath = async (path: Cell[]) => {
    for (let i = 1; i < path.length - 1; i++) {
      const node = path[i];
      node.type = CELL_TYPES.PATH;
      setGrid([...grid]);
      await new Promise<void>(resolve => setTimeout(resolve, 50));
    }
  };

  const generateMaze = () => {
    if (isRunning) return;
    
    const newGrid: Cell[][] = grid.map(row =>
      row.map(cell => ({
        ...cell,
        type: cell.type === CELL_TYPES.START || cell.type === CELL_TYPES.END 
          ? cell.type : CELL_TYPES.WALL
      }))
    );

    const stack = [{ row: startPos.row, col: startPos.col }];
    const visited = new Set<string>();
    visited.add(`${startPos.row},${startPos.col}`);

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const neighbors = [];
      
      const directions = [[-2, 0], [2, 0], [0, -2], [0, 2]];
      for (const [dr, dc] of directions) {
        const newRow = current.row + dr;
        const newCol = current.col + dc;
        if (
          newRow > 0 && newRow < GRID_ROWS - 1 &&
          newCol > 0 && newCol < GRID_COLS - 1 &&
          !visited.has(`${newRow},${newCol}`)
        ) {
          neighbors.push({ row: newRow, col: newCol, dr, dc });
        }
      }

      if (neighbors.length > 0) {
        const next = neighbors[Math.floor(Math.random() * neighbors.length)];
        const wallRow = current.row + next.dr / 2;
        const wallCol = current.col + next.dc / 2;
        
        newGrid[next.row][next.col].type = CELL_TYPES.EMPTY;
        newGrid[wallRow][wallCol].type = CELL_TYPES.EMPTY;
        
        visited.add(`${next.row},${next.col}`);
        stack.push(next);
      } else {
        stack.pop();
      }
    }

    setGrid(newGrid);
  };

  const clearWalls = () => {
    if (isRunning) return;
    const newGrid: Cell[][] = grid.map(row =>
      row.map(cell => ({
        ...cell,
        type: cell.type === CELL_TYPES.WALL ? CELL_TYPES.EMPTY : cell.type
      }))
    );
    setGrid(newGrid);
  };

  const clearPath = () => {
    if (isRunning) return;
    const newGrid: Cell[][] = grid.map(row =>
      row.map(cell => ({
        ...cell,
        type: cell.type === CELL_TYPES.VISITED || cell.type === CELL_TYPES.PATH || cell.type === CELL_TYPES.CURRENT
          ? CELL_TYPES.EMPTY : cell.type
      }))
    );
    setGrid(newGrid);
    setStats({ visited: 0, pathLength: 0, time: 0 });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-5xl font-bold text-white mb-2">Pathfinding Visualizer</h1>
          <p className="text-gray-300">Explore different pathfinding algorithms in action</p>
        </div>

        {/* Controls */}
        <div className="bg-gray-800 rounded-lg p-4 mb-4 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Algorithm Selection */}
            <div>
              <label className="block text-white text-sm font-semibold mb-2">Algorithm</label>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value as AlgorithmType)}
                disabled={isRunning}
                className="w-full bg-gray-700 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.entries(ALGORITHMS).map(([key, name]) => (
                  <option key={key} value={key}>{name}</option>
                ))}
              </select>
            </div>

            {/* Draw Mode */}
            <div>
              <label className="block text-white text-sm font-semibold mb-2">Draw Mode</label>
              <select
                value={drawMode}
                onChange={(e) => setDrawMode(e.target.value as 'wall' | 'erase' | 'start' | 'end')}
                disabled={isRunning}
                className="w-full bg-gray-700 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="wall">Wall</option>
                <option value="erase">Erase</option>
                <option value="start">Start Point</option>
                <option value="end">End Point</option>
              </select>
            </div>

            {/* Speed Control */}
            <div>
              <label className="block text-white text-sm font-semibold mb-2">Speed: {speed}%</label>
              <input
                type="range"
                min="1"
                max="100"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={visualizeAlgorithm}
                disabled={isRunning}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded px-4 py-2 font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <Play size={18} /> Start
              </button>
              <button
                onClick={clearPath}
                disabled={isRunning}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded px-4 py-2 font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw size={18} /> Clear
              </button>
            </div>
          </div>

          {/* Additional Controls */}
          <div className="mt-4 flex gap-2 flex-wrap">
            <button
              onClick={generateMaze}
              disabled={isRunning}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded px-4 py-2 font-semibold transition-colors flex items-center gap-2"
            >
              <Zap size={18} /> Generate Maze
            </button>
            <button
              onClick={clearWalls}
              disabled={isRunning}
              className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded px-4 py-2 font-semibold transition-colors"
            >
              Clear Walls
            </button>
            <button
              onClick={initializeGrid}
              disabled={isRunning}
              className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded px-4 py-2 font-semibold transition-colors"
            >
              Reset Grid
            </button>
            <button
              onClick={() => setShowInfo(!showInfo)}
              className="bg-gray-600 hover:bg-gray-700 text-white rounded px-4 py-2 font-semibold transition-colors flex items-center gap-2"
            >
              <Info size={18} /> Info
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-gray-800 rounded-lg p-4 mb-4 shadow-2xl">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-gray-400 text-sm">Nodes Visited</div>
              <div className="text-white text-2xl font-bold">{stats.visited}</div>
            </div>
            <div>
              <div className="text-gray-400 text-sm">Path Length</div>
              <div className="text-white text-2xl font-bold">{stats.pathLength}</div>
            </div>
            <div>
              <div className="text-gray-400 text-sm">Time (ms)</div>
              <div className="text-white text-2xl font-bold">{stats.time}</div>
            </div>
          </div>
        </div>

        {/* Info Panel */}
        {showInfo && (
          <div className="bg-gray-800 rounded-lg p-4 mb-4 shadow-2xl">
            <h3 className="text-white text-xl font-bold mb-2">How to Use</h3>
            <ul className="text-gray-300 space-y-2">
              <li>🟩 <strong>Green</strong> = Start Point</li>
              <li>🟥 <strong>Red</strong> = End Point</li>
              <li>⬛ <strong>Dark Gray</strong> = Wall (blocks path)</li>
              <li>🟦 <strong>Blue</strong> = Visited nodes</li>
              <li>🟪 <strong>Purple</strong> = Final path</li>
            </ul>
            <h4 className="text-white text-lg font-bold mt-4 mb-2">Algorithm Comparison</h4>
            <ul className="text-gray-300 space-y-2 text-sm">
              <li><strong>A*:</strong> Optimal & efficient, uses distance + heuristic</li>
              <li><strong>Dijkstra:</strong> Optimal, explores uniformly in all directions</li>
              <li><strong>BFS:</strong> Optimal for unweighted graphs, explores layer by layer</li>
              <li><strong>DFS:</strong> Not optimal, explores deeply before backtracking</li>
              <li><strong>Greedy:</strong> Fast but not optimal, only uses heuristic</li>
            </ul>
          </div>
        )}

        {/* Grid */}
        <div className="bg-gray-800 rounded-lg p-4 shadow-2xl overflow-auto">
          <div 
            className="inline-block"
            onMouseLeave={() => setIsMouseDown(false)}
          >
            {grid.map((row, rowIdx) => (
              <div key={rowIdx} className="flex">
                {row.map((cell, colIdx) => (
                  <div
                    key={`${rowIdx}-${colIdx}`}
                    className={getCellClassName(cell)}
                    style={{ width: CELL_SIZE, height: CELL_SIZE }}
                    onMouseDown={() => handleMouseDown(rowIdx, colIdx)}
                    onMouseEnter={() => handleMouseEnter(rowIdx, colIdx)}
                    onMouseUp={() => setIsMouseDown(false)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 text-center text-gray-400 text-sm">
          Click and drag to draw walls • Change draw mode to move start/end points • Select algorithm and hit Start!
        </div>
      </div>
    </div>
  );
};

export default PathfindingVisualizer;